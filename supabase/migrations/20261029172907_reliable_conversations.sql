begin;
alter table public.automation_runs add column dispatch_attempts integer not null default 0 check(dispatch_attempts between 0 and 3);
alter table public.ticket_messages add column client_request_id uuid;
create unique index messages_request_id on public.ticket_messages(ticket_id,author_id,client_request_id) where client_request_id is not null;
create index messages_cursor on public.ticket_messages(ticket_id,created_at,id);
create index runs_recovery on public.automation_runs(state,dispatched_at,created_at) where state in ('pending','dispatched');

create or replace function public.submit_ticket(p_request_id uuid,p_question text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tickets; r public.automation_runs; uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'UNAUTHORIZED' using errcode='42501'; end if;
 if p_request_id is null or p_question is null or length(btrim(p_question))<5 or length(p_question)>4000 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 perform 1 from public.profiles where id=uid for update;
 select * into t from public.tickets where student_id=uid and client_request_id=p_request_id;
 if found then
  if t.question<>btrim(p_question) then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='22023'; end if;
  select * into r from public.automation_runs where id=t.active_run_id;
  return jsonb_build_object('ticket_id',t.id,'run_id',r.id,'dispatch',r.state='pending' and t.status='processing');
 end if;
 if (select count(*) from public.tickets where student_id=uid and created_at>now()-interval '1 hour')>=10 then raise exception 'RATE_LIMIT' using errcode='P0001'; end if;
 insert into public.tickets(student_id,question,client_request_id,status) values(uid,btrim(p_question),p_request_id,'processing') returning * into t;
 insert into public.automation_runs(ticket_id,question) values(t.id,t.question) returning * into r;
 update public.tickets set active_run_id=r.id where id=t.id;
 insert into public.audit_events(actor_id,ticket_id,action) values(uid,t.id,'ticket_submitted');
 return jsonb_build_object('ticket_id',t.id,'run_id',r.id,'dispatch',true);
end $$;

create or replace function public.retry_ticket(p_ticket_id uuid,p_question text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tickets; r public.automation_runs; old_run public.automation_runs; q text; n integer; previous_reply text; asked text; dept text;
begin
 select * into t from public.tickets where id=p_ticket_id and student_id=(select auth.uid()) for update;
 if not found then raise exception 'NOT_FOUND' using errcode='42501'; end if;
 select * into old_run from public.automation_runs where id=t.active_run_id;
 if t.status='processing' and old_run.created_at>now()-interval '5 minutes' then raise exception 'STILL_PROCESSING' using errcode='22023'; end if;
 if t.status not in ('processing','automation_error','needs_clarification') then raise exception 'INVALID_TRANSITION' using errcode='22023'; end if;
 if p_question is not null and (length(btrim(p_question))<1 or length(p_question)>2000) then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 q:=coalesce(old_run.question,t.question);
 if p_question is not null then
  select body into previous_reply from public.ticket_messages where ticket_id=t.id and kind='student' order by created_at desc,id desc limit 1;
  select body into asked from public.ticket_messages where ticket_id=t.id and kind='system' order by created_at desc,id desc limit 1;
  -- The classifier accepts 4,000 characters; retain a bounded context and the whole latest reply.
  q:='Original request: '||left(t.question,1200)||E'\nPrevious clarification: '||left(coalesce(previous_reply,''),400)||E'\nQuestion asked: '||left(coalesce(asked,''),300)||E'\nLatest clarification: '||btrim(p_question);
 end if;
 select coalesce(max(attempt),0)+1 into n from public.automation_runs where ticket_id=t.id;
 update public.automation_runs set state='failed',error_code='SUPERSEDED',completed_at=now() where id=old_run.id and state not in ('completed','failed');
 if p_question is not null then insert into public.ticket_messages(ticket_id,author_id,kind,body) values(t.id,auth.uid(),'student',btrim(p_question)); end if;
 if n>3 then
  dept:=coalesce(t.goal_context->>'department',t.category,'other');
  if not exists(select 1 from public.departments where id=dept and active) then dept:='other'; end if;
  update public.tickets set status='routed_to_staff',department_id=dept,category=dept,resolution=null where id=t.id;
  insert into public.ticket_messages(ticket_id,kind,body) values(t.id,'system','Automatic review reached its retry limit. Your conversation is now in the department queue for invited staff review. No external staff notification was sent.');
  insert into public.audit_events(actor_id,ticket_id,action) values(auth.uid(),t.id,'retry_limit_staff_referral');
  return jsonb_build_object('ticket_id',t.id,'run_id',null,'dispatch',false,'escalated',true);
 end if;
 insert into public.automation_runs(ticket_id,question,attempt) values(t.id,q,n) returning * into r;
 update public.tickets set status='processing',active_run_id=r.id,resolution=null where id=t.id;
 insert into public.audit_events(actor_id,ticket_id,action) values(auth.uid(),t.id,'automation_retried');
 return jsonb_build_object('ticket_id',t.id,'run_id',r.id,'dispatch',true);
end $$;

create function private.student_reply(p_ticket_id uuid,p_body text,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tickets; existing public.ticket_messages; uid uuid:=auth.uid(); dept text;
begin
 select * into t from public.tickets where id=p_ticket_id and student_id=uid for update;
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if p_request_id is null or p_body is null or length(btrim(p_body))<1 or length(p_body)>12000 then raise exception 'INVALID_INPUT' using errcode='22023'; end if;
 select * into existing from public.ticket_messages where ticket_id=t.id and author_id=uid and client_request_id=p_request_id;
 if found then
  if existing.body<>btrim(p_body) then raise exception 'IDEMPOTENCY_CONFLICT' using errcode='22023'; end if;
  return jsonb_build_object('ok',true,'duplicate',true);
 end if;
 if t.status not in ('answered','routed_to_staff','in_progress') then raise exception 'INVALID_TRANSITION' using errcode='22023'; end if;
 insert into public.ticket_messages(ticket_id,author_id,kind,body,client_request_id) values(t.id,uid,'student',btrim(p_body),p_request_id);
 if t.status='answered' then
  dept:=coalesce(t.category,'other');
  if not exists(select 1 from public.departments where id=dept and active) then dept:='other'; end if;
  update public.tickets set status='routed_to_staff',department_id=dept,resolution=null where id=t.id;
  insert into public.ticket_messages(ticket_id,kind,body) values(t.id,'system','Your follow-up is now in the department queue for invited staff review. The earlier sample guidance remains in this conversation. No external staff notification was sent.');
 else update public.tickets set updated_at=now() where id=t.id;
 end if;
 insert into public.audit_events(actor_id,ticket_id,action) values(uid,t.id,'student_reply');
 return jsonb_build_object('ok',true,'duplicate',false);
end $$;
create function public.student_reply(p_ticket_id uuid,p_body text,p_request_id uuid) returns jsonb
language sql security invoker set search_path='' as $$select private.student_reply(p_ticket_id,p_body,p_request_id)$$;
revoke insert on public.ticket_messages from authenticated;
revoke all(ticket_id,author_id,kind,body) on public.ticket_messages from authenticated;
revoke all on function private.student_reply(uuid,text,uuid),public.student_reply(uuid,text,uuid) from public,anon,authenticated;
grant execute on function private.student_reply(uuid,text,uuid),public.student_reply(uuid,text,uuid) to authenticated;

create function public.ticket_message_page(p_ticket_id uuid,p_time timestamptz default null,p_id uuid default null,p_newer boolean default false,p_limit integer default 51)
returns table(id uuid,kind text,body text,created_at timestamptz)
language sql stable security invoker set search_path='' as $$
 select m.id,m.kind,m.body,m.created_at from public.ticket_messages m
 where m.ticket_id=p_ticket_id and ((p_time is null and p_id is null) or (p_time is not null and p_id is not null and
  case when p_newer then (m.created_at,m.id)>(p_time,p_id) else (m.created_at,m.id)<(p_time,p_id) end))
 order by case when p_newer then m.created_at end asc,case when p_newer then m.id end asc,
  case when not p_newer then m.created_at end desc,case when not p_newer then m.id end desc
 limit greatest(1,least(coalesce(p_limit,51),101));
$$;
revoke all on function public.ticket_message_page(uuid,timestamptz,uuid,boolean,integer) from public,anon,authenticated;
grant execute on function public.ticket_message_page(uuid,timestamptz,uuid,boolean,integer) to authenticated;

create function public.claim_automation_dispatch(p_run_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare t public.tickets; r public.automation_runs;
begin
 select t0.* into t from public.tickets t0 join public.automation_runs r0 on r0.ticket_id=t0.id where r0.id=p_run_id for update of t0;
 if not found or t.status<>'processing' or t.active_run_id is distinct from p_run_id then return null; end if;
 select * into r from public.automation_runs where id=p_run_id for update;
 if r.state not in ('pending','dispatched') or (r.state='dispatched' and r.dispatched_at>now()-interval '5 minutes') then return null; end if;
 if r.dispatch_attempts>=3 or r.created_at<now()-interval '15 minutes' then
  update public.automation_runs set state='failed',completed_at=now(),error_code='DISPATCH_EXHAUSTED' where id=r.id;
  update public.tickets set status='automation_error' where id=t.id;
  insert into public.audit_events(ticket_id,action) values(t.id,'dispatch_exhausted');
  return null;
 end if;
 update public.automation_runs set state='dispatched',dispatched_at=now(),dispatch_attempts=dispatch_attempts+1,error_code=null where id=r.id;
 return jsonb_build_object('id',r.id,'ticket_id',t.id,'question',r.question,'goal_context',t.goal_context);
end $$;
create function public.dispatch_candidates() returns setof uuid language sql stable security definer set search_path='' as $$
 select r.id from public.automation_runs r join public.tickets t on t.active_run_id=r.id
 where t.status='processing' and (r.state='pending' or (r.state='dispatched' and r.dispatched_at<now()-interval '5 minutes'))
 order by r.created_at limit 20;
$$;
revoke all on function public.claim_automation_dispatch(uuid),public.dispatch_candidates() from public,anon,authenticated;
grant execute on function public.claim_automation_dispatch(uuid),public.dispatch_candidates() to service_role;
commit;
