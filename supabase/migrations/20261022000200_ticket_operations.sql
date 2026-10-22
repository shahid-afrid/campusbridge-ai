begin;
alter table public.tickets add column client_request_id uuid not null default gen_random_uuid();
alter table public.tickets add constraint tickets_idempotency unique(student_id,client_request_id);
alter table public.tickets add column active_run_id uuid;
alter table public.automation_runs add column question text check(length(question) between 5 and 4000);
alter table public.automation_runs add column dispatched_at timestamptz;
alter table public.tickets add constraint tickets_active_run foreign key(active_run_id) references public.automation_runs(id) on delete set null;

create function public.submit_ticket(p_request_id uuid,p_question text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tickets; r public.automation_runs; uid uuid := auth.uid();
begin
 if uid is null then raise exception 'UNAUTHORIZED' using errcode='42501'; end if;
 if p_request_id is null or length(btrim(p_question))<5 or length(p_question)>4000 or p_question is null then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 perform 1 from public.profiles where id=uid for update;
 select * into t from public.tickets where student_id=uid and client_request_id=p_request_id;
 if found then
  if t.question<>btrim(p_question) then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='22023'; end if;
  return jsonb_build_object('ticket_id',t.id,'run_id',t.active_run_id,'dispatch',false);
 end if;
 if (select count(*) from public.tickets where student_id=uid and created_at>now()-interval '1 hour') >= 10 then raise exception 'RATE_LIMIT' using errcode='P0001'; end if;
 insert into public.tickets(student_id,question,client_request_id,status) values(uid,btrim(p_question),p_request_id,'processing') returning * into t;
 insert into public.automation_runs(ticket_id,question) values(t.id,t.question) returning * into r;
 update public.tickets set active_run_id=r.id where id=t.id;
 insert into public.audit_events(actor_id,ticket_id,action) values(uid,t.id,'ticket_submitted');
 return jsonb_build_object('ticket_id',t.id,'run_id',r.id,'dispatch',true);
end $$;

create function public.retry_ticket(p_ticket_id uuid,p_question text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tickets; r public.automation_runs; old_run public.automation_runs; q text; n integer;
begin
 select * into t from public.tickets where id=p_ticket_id and student_id=(select auth.uid()) for update;
 if not found then raise exception 'NOT_FOUND' using errcode='42501'; end if;
 select * into old_run from public.automation_runs where id=t.active_run_id;
 if t.status='processing' and old_run.created_at>now()-interval '5 minutes' then raise exception 'STILL_PROCESSING' using errcode='22023'; end if;
 if t.status not in ('processing','automation_error','needs_clarification') then raise exception 'INVALID_TRANSITION' using errcode='22023'; end if;
 q:=coalesce(nullif(btrim(p_question),''),t.question);
 if length(q)<5 or length(q)>4000 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 select coalesce(max(attempt),0)+1 into n from public.automation_runs where ticket_id=t.id;
 if n>3 then raise exception 'RETRY_LIMIT' using errcode='22023'; end if;
 update public.automation_runs set state='failed',error_code='SUPERSEDED',completed_at=now() where id=old_run.id and state not in ('completed','failed');
 insert into public.automation_runs(ticket_id,question,attempt) values(t.id,q,n) returning * into r;
 update public.tickets set status='processing',active_run_id=r.id,resolution=null where id=t.id;
 if p_question is not null then insert into public.ticket_messages(ticket_id,author_id,kind,body) values(t.id,auth.uid(),'student',q); end if;
 insert into public.audit_events(actor_id,ticket_id,action) values(auth.uid(),t.id,'automation_retried');
 return jsonb_build_object('ticket_id',t.id,'run_id',r.id,'dispatch',true);
end $$;

create function public.staff_update_ticket(p_ticket_id uuid,p_status text,p_body text) returns void
language plpgsql security definer set search_path='' as $$
declare t public.tickets;
begin
 select * into t from public.tickets where id=p_ticket_id for update;
 if not found or not (private.can_staff_department(t.department_id) or private.is_admin()) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if t.status not in ('routed_to_staff','in_progress','resolved') or p_status not in ('in_progress','resolved','closed') or
  (p_status='closed' and t.status<>'resolved') or (t.status='resolved' and p_status<>'closed') then raise exception 'INVALID_TRANSITION' using errcode='22023'; end if;
 if p_body is null or length(btrim(p_body))<1 or length(p_body)>12000 then raise exception 'REPLY_REQUIRED' using errcode='22023'; end if;
 update public.tickets set status=p_status,assigned_to=auth.uid(),resolution=case when p_status='resolved' then btrim(p_body) else resolution end where id=t.id;
 insert into public.ticket_messages(ticket_id,author_id,kind,body) values(t.id,auth.uid(),'staff',btrim(p_body));
 insert into public.audit_events(actor_id,ticket_id,action) values(auth.uid(),t.id,'staff_'||p_status);
end $$;

-- Service-only: the server verifies the per-run HMAC before calling this transaction.
create function public.complete_automation(p_run_id uuid,p_result jsonb) returns text
language plpgsql security definer set search_path='' as $$
declare r public.automation_runs; t public.tickets; a public.knowledge_articles; s text; msg text; v_category text;
begin
 -- Lock order matches retry_ticket: ticket first, then its run.
 select t0.* into t from public.tickets t0 join public.automation_runs r0 on r0.ticket_id=t0.id where r0.id=p_run_id for update of t0;
 if not found then raise exception 'NOT_FOUND' using errcode='22023'; end if;
 select * into r from public.automation_runs where id=p_run_id for update;
 if r.state='completed' then return 'duplicate'; end if;
 if t.active_run_id is distinct from r.id or r.state='failed' or t.status<>'processing' then return 'stale'; end if;
 if r.created_at < now()-interval '15 minutes' then raise exception 'EXPIRED_RUN' using errcode='22023'; end if;
 if p_result->>'ticket_id' is distinct from t.id::text or p_result->>'schema_version' is distinct from '1.0' then raise exception 'INVALID_RESULT' using errcode='22023'; end if;
 s:=p_result->>'status'; v_category:=p_result->>'category'; msg:=p_result->>'message';
 if s not in ('answered','needs_clarification','referral_prepared','automation_error','invalid_input') or s is null or msg is null or length(msg) not between 1 and 12000 then raise exception 'INVALID_RESULT' using errcode='22023'; end if;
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
  intent=left(p_result->>'intent',200),summary=left(p_result->>'summary',2000),resolution=case when s='answered' then msg else null end
  where id=t.id;
 insert into public.ticket_messages(ticket_id,kind,body) values(t.id,'system',msg);
 insert into public.audit_events(ticket_id,action) values(t.id,'automation_'||s);
 return 'applied';
end $$;

create function public.admin_save_article(p_id text,p_title text,p_answer text,p_department text,p_published boolean) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not private.is_admin() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_id !~ '^[A-Z0-9_-]{1,80}$' then raise exception 'INVALID_ID' using errcode='22023'; end if;
 insert into public.knowledge_articles(id,title,answer,department_id,published,sample_data,reviewed_at)
 values(p_id,btrim(p_title),btrim(p_answer),p_department,p_published,true,now())
 on conflict(id) do update set title=excluded.title,answer=excluded.answer,department_id=excluded.department_id,published=excluded.published,reviewed_at=now();
 insert into public.audit_events(actor_id,action) values(auth.uid(),'sample_article_reviewed');
end $$;

revoke all on function public.submit_ticket(uuid,text),public.retry_ticket(uuid,text),public.staff_update_ticket(uuid,text,text),public.complete_automation(uuid,jsonb),public.admin_save_article(text,text,text,text,boolean) from public,anon,authenticated;
grant execute on function public.submit_ticket(uuid,text),public.retry_ticket(uuid,text),public.staff_update_ticket(uuid,text,text),public.admin_save_article(text,text,text,text,boolean) to authenticated;
grant execute on function public.complete_automation(uuid,jsonb) to service_role;
-- Direct inserts cannot bypass the shared database rate limit or job transaction.
revoke insert on public.tickets from authenticated;
revoke insert(student_id,question) on public.tickets from authenticated;
commit;
