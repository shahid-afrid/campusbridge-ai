begin;
create table public.opportunities (
 id uuid primary key default gen_random_uuid(),
 slug text not null unique check(slug ~ '^[a-z0-9-]{3,80}$'),
 title text not null check(length(title) between 1 and 200),
 description text not null check(length(description) between 1 and 4000),
 issuer text not null check(length(issuer) between 1 and 160),
 source_label text not null check(length(source_label) between 1 and 200),
 source_url text check(source_url is null or source_url ~ '^https://'),
 application_url text check(application_url is null or application_url ~ '^https://'),
 deadline_at timestamptz not null,
 timezone text not null default 'Asia/Kolkata',
 reviewed_at timestamptz not null default now(),
 review_expires_at timestamptz not null check(review_expires_at>reviewed_at),
 version integer not null default 1 check(version>0),
 publish_status text not null default 'draft' check(publish_status in ('draft','published','withdrawn')),
 sample_data boolean not null default true,
 created_at timestamptz not null default now(),
 check(sample_data or (source_url is not null and application_url is not null))
);
create table public.opportunity_steps (
 id uuid primary key default gen_random_uuid(),
 opportunity_id uuid not null references public.opportunities(id) on delete cascade,
 sequence integer not null check(sequence between 1 and 20),
 title text not null check(length(title) between 1 and 160),
 instructions text not null check(length(instructions) between 1 and 2000),
 department_id text references public.departments(id),
 required boolean not null default true,
 unique(opportunity_id,sequence),unique(id,opportunity_id)
);
create table public.student_opportunities (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles(id) on delete cascade,
 opportunity_id uuid not null references public.opportunities(id),
 opportunity_version integer not null check(opportunity_version>0),
 created_at timestamptz not null default now(),
 unique(student_id,opportunity_id),unique(id,opportunity_id)
);
create table public.student_step_progress (
 id uuid primary key default gen_random_uuid(),
 enrollment_id uuid not null,
 opportunity_id uuid not null,
 step_id uuid not null,
 status text not null default 'not_started' check(status in ('not_started','in_progress','blocked','self_reported_complete')),
 note text not null default '' check(length(note)<=1500),
 ticket_id uuid unique references public.tickets(id) on delete set null,
 updated_at timestamptz not null default now(),
 unique(enrollment_id,step_id),
 foreign key(enrollment_id,opportunity_id) references public.student_opportunities(id,opportunity_id) on delete cascade,
 foreign key(step_id,opportunity_id) references public.opportunity_steps(id,opportunity_id)
);
create index student_opportunities_opportunity on public.student_opportunities(opportunity_id);
create index progress_step on public.student_step_progress(step_id,opportunity_id);
create index progress_opportunity on public.student_step_progress(opportunity_id);
create index opportunity_steps_department on public.opportunity_steps(department_id);
alter table public.tickets add column goal_context jsonb check(goal_context is null or jsonb_typeof(goal_context)='object');

alter table public.opportunities enable row level security;
alter table public.opportunity_steps enable row level security;
alter table public.student_opportunities enable row level security;
alter table public.student_step_progress enable row level security;
revoke all on public.opportunities,public.opportunity_steps,public.student_opportunities,public.student_step_progress from public,anon,authenticated;
grant select on public.opportunities,public.opportunity_steps,public.student_opportunities,public.student_step_progress to authenticated;
grant all on public.opportunities,public.opportunity_steps,public.student_opportunities,public.student_step_progress to service_role;
create policy opportunities_read on public.opportunities for select to authenticated using (
 publish_status='published' or (select private.is_admin()) or exists(select 1 from public.student_opportunities e where e.opportunity_id=opportunities.id)
);
create policy opportunity_steps_read on public.opportunity_steps for select to authenticated using (exists(select 1 from public.opportunities o where o.id=opportunity_id));
create policy student_opportunities_read on public.student_opportunities for select to authenticated using(student_id=(select auth.uid()));
create policy student_progress_read on public.student_step_progress for select to authenticated using(exists(select 1 from public.student_opportunities e where e.id=enrollment_id));

create function private.enroll_opportunity(p_opportunity_id uuid) returns uuid
language plpgsql security definer set search_path='' as $$
declare o public.opportunities; eid uuid; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'UNAUTHORIZED' using errcode='42501'; end if;
 perform 1 from public.profiles where id=uid for update;
 select * into o from public.opportunities where id=p_opportunity_id;
 if not found or o.publish_status<>'published' or o.deadline_at<=now() or o.review_expires_at<=now() then raise exception 'OPPORTUNITY_INACTIVE' using errcode='22023'; end if;
 insert into public.student_opportunities(student_id,opportunity_id,opportunity_version) values(uid,o.id,o.version) on conflict(student_id,opportunity_id) do nothing;
 select id into eid from public.student_opportunities where student_id=uid and opportunity_id=o.id;
 insert into public.student_step_progress(enrollment_id,opportunity_id,step_id) select eid,o.id,s.id from public.opportunity_steps s where s.opportunity_id=o.id on conflict(enrollment_id,step_id) do nothing;
 return eid;
end $$;
create function private.update_opportunity_step(p_enrollment_id uuid,p_step_id uuid,p_status text) returns void
language plpgsql security definer set search_path='' as $$
declare e public.student_opportunities; o public.opportunities;
begin
 select * into e from public.student_opportunities where id=p_enrollment_id and student_id=(select auth.uid()) for update;
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into o from public.opportunities where id=e.opportunity_id;
 if o.publish_status<>'published' or o.deadline_at<=now() or o.review_expires_at<=now() then raise exception 'OPPORTUNITY_INACTIVE' using errcode='22023'; end if;
 if e.opportunity_version<>o.version then raise exception 'SOURCE_CHANGED' using errcode='22023'; end if;
 if p_status is null or p_status not in ('not_started','in_progress','blocked','self_reported_complete') then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 update public.student_step_progress set status=p_status,updated_at=now() where enrollment_id=e.id and step_id=p_step_id and opportunity_id=o.id;
 if not found then raise exception 'INVALID_STEP' using errcode='22023'; end if;
end $$;
create function private.request_step_help(p_enrollment_id uuid,p_step_id uuid,p_reason text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare e public.student_opportunities; o public.opportunities; s public.opportunity_steps; p public.student_step_progress; result jsonb; uid uuid:=auth.uid(); dept text;
begin
 if uid is null then raise exception 'UNAUTHORIZED' using errcode='42501'; end if;
 perform 1 from public.profiles where id=uid for update;
 select * into e from public.student_opportunities where id=p_enrollment_id and student_id=uid for update;
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into p from public.student_step_progress where enrollment_id=e.id and step_id=p_step_id;
 if not found then raise exception 'INVALID_STEP' using errcode='22023'; end if;
 if p.ticket_id is not null then return jsonb_build_object('ticket_id',p.ticket_id,'dispatch',false); end if;
 select * into o from public.opportunities where id=e.opportunity_id;
 if o.publish_status<>'published' or o.deadline_at<=now() or o.review_expires_at<=now() then raise exception 'OPPORTUNITY_INACTIVE' using errcode='22023'; end if;
 if e.opportunity_version<>o.version then raise exception 'SOURCE_CHANGED' using errcode='22023'; end if;
 if p_reason is null or length(btrim(p_reason))<5 or length(p_reason)>1500 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 select * into s from public.opportunity_steps where id=p_step_id and opportunity_id=o.id;
 dept:=coalesce(s.department_id,'other');
 if not exists(select 1 from public.departments where id=dept and active) then raise exception 'DEPARTMENT_UNAVAILABLE' using errcode='22023'; end if;
 result:=public.submit_ticket(p.id,'Opportunity: '||o.title||E'\nBlocked step: '||s.title||E'\nStudent needs help: '||btrim(p_reason));
 update public.tickets set goal_context=jsonb_build_object('kind','opportunity_blocker','opportunity_id',o.id,'step_id',s.id,'opportunity_title',o.title,'step_title',s.title,'department',dept,'source_version',o.version,'sample_data',o.sample_data) where id=(result->>'ticket_id')::uuid and student_id=uid;
 update public.student_step_progress set status='blocked',note=btrim(p_reason),ticket_id=(result->>'ticket_id')::uuid,updated_at=now() where id=p.id;
 return result;
end $$;

-- Public wrappers retain invoker rights; private implementations validate ownership before each write.
create function public.enroll_opportunity(p_opportunity_id uuid) returns uuid language sql security invoker set search_path='' as $$select private.enroll_opportunity(p_opportunity_id)$$;
create function public.update_opportunity_step(p_enrollment_id uuid,p_step_id uuid,p_status text) returns void language sql security invoker set search_path='' as $$select private.update_opportunity_step(p_enrollment_id,p_step_id,p_status)$$;
create function public.request_step_help(p_enrollment_id uuid,p_step_id uuid,p_reason text) returns jsonb language sql security invoker set search_path='' as $$select private.request_step_help(p_enrollment_id,p_step_id,p_reason)$$;
revoke all on function private.enroll_opportunity(uuid),private.update_opportunity_step(uuid,uuid,text),private.request_step_help(uuid,uuid,text),public.enroll_opportunity(uuid),public.update_opportunity_step(uuid,uuid,text),public.request_step_help(uuid,uuid,text) from public,anon,authenticated;
grant execute on function private.enroll_opportunity(uuid),private.update_opportunity_step(uuid,uuid,text),private.request_step_help(uuid,uuid,text),public.enroll_opportunity(uuid),public.update_opportunity_step(uuid,uuid,text),public.request_step_help(uuid,uuid,text) to authenticated;

-- Synthetic brief. These are demonstration tasks, never asserted to be a real scholarship or college policy.
insert into public.opportunities(slug,title,description,issuer,source_label,reviewed_at,deadline_at,review_expires_at,publish_status,sample_data)
values('scholarship-readiness-demo','Scholarship application readiness','Practise turning a notice into an action plan, then get contextual help with a blocked prerequisite. This is a synthetic scenario: no scholarship, award or real application is offered.','CampusBridge demonstration','Synthetic case brief · version 1','2026-10-29T00:00:00Z','2026-11-15T18:29:59Z','2026-11-16T18:29:59Z','published',true);
insert into public.opportunity_steps(opportunity_id,sequence,title,instructions,department_id)
select o.id,v.sequence,v.title,v.instructions,v.department from public.opportunities o cross join (values
 (1,'Read the demonstration brief','Review this synthetic scenario and its demonstration deadline. No real eligibility rules or awards are implied.',null),
 (2,'Prepare your application checklist','Identify what you still need. Keep documents with you; do not upload identity records, bank details or certificates here.',null),
 (3,'Arrange the college document','For this demonstration, practise requesting a bonafide certificate. If blocked, explain the issue and route a support request to Student Services. This is not an official procedure.','certificates'),
 (4,'Record your next step','In a real case, use the authoritative application portal. This demonstration has no submission portal. Marking done here is only your own progress report.',null)
) as v(sequence,title,instructions,department) where o.slug='scholarship-readiness-demo';
-- The database, rather than a model response, owns prerequisite routing.
create or replace function public.complete_automation(p_run_id uuid,p_result jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare r public.automation_runs; t public.tickets; a public.knowledge_articles; s text; msg text; v_category text;
begin
 select t0.* into t from public.tickets t0 join public.automation_runs r0 on r0.ticket_id=t0.id where r0.id=p_run_id for update of t0;
 if not found then raise exception 'NOT_FOUND' using errcode='22023'; end if;
 select * into r from public.automation_runs where id=p_run_id for update;
 if r.state='completed' then return 'duplicate'; end if;
 if t.active_run_id is distinct from r.id or r.state='failed' or t.status<>'processing' then return 'stale'; end if;
 if r.created_at < now()-interval '15 minutes' then raise exception 'EXPIRED_RUN' using errcode='22023'; end if;
 if p_result->>'ticket_id' is distinct from t.id::text or p_result->>'schema_version' is distinct from '1.0' then raise exception 'INVALID_RESULT' using errcode='22023'; end if;
 s:=p_result->>'status'; v_category:=p_result->>'category'; msg:=p_result->>'message';
 if s not in ('answered','needs_clarification','referral_prepared','automation_error','invalid_input') or s is null or msg is null or length(msg) not between 1 and 12000 then raise exception 'INVALID_RESULT' using errcode='22023'; end if;
 if t.goal_context->>'kind'='opportunity_blocker' and s in ('answered','needs_clarification','referral_prepared') then
  s:='referral_prepared';v_category:=t.goal_context->>'department';
  p_result:=p_result||jsonb_build_object('status',s,'category',v_category,'intent','opportunity_blocker','source',null);
 end if;
 if s in ('answered','needs_clarification','referral_prepared') and not exists(select 1 from public.departments where id=v_category and active) then raise exception 'INVALID_CATEGORY' using errcode='22023'; end if;
 if s='answered' then
  select * into a from public.knowledge_articles where id=p_result#>>'{source,id}' and department_id=v_category and published;
  if not found then raise exception 'UNAPPROVED_ANSWER' using errcode='22023'; end if;
  msg:=a.answer;
 elsif s='referral_prepared' then
  msg:='Your request is in the '||(select name from public.departments where id=v_category)||' queue. This pilot uses invited staff testers; no external staff notification has been sent.';
 end if;
 update public.automation_runs set state='completed',result=p_result,completed_at=now() where id=r.id;
 update public.tickets set status=case s when 'referral_prepared' then 'routed_to_staff' when 'invalid_input' then 'automation_error' else s end,
  category=case when s in ('answered','needs_clarification','referral_prepared') then v_category else null end,
  department_id=case when s='referral_prepared' then v_category else null end,
  intent=left(p_result->>'intent',200),summary=left(p_result->>'summary',2000),resolution=case when s='answered' then msg else null end where id=t.id;
 insert into public.ticket_messages(ticket_id,kind,body) values(t.id,'system',msg);
 insert into public.audit_events(ticket_id,action) values(t.id,'automation_'||s);
 return 'applied';
end $$;
commit;
