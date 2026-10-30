begin;
insert into auth.users(id,email,raw_user_meta_data) values
 ('73000000-0000-4000-8000-000000000001','reliability-owner@example.invalid','{}'),
 ('73000000-0000-4000-8000-000000000002','reliability-other@example.invalid','{}');
set local role authenticated;
set local request.jwt.claims='{"sub":"73000000-0000-4000-8000-000000000001"}';
do $$declare a jsonb;b jsonb;begin
 a:=public.submit_ticket('74000000-0000-4000-8000-000000000001','How do I get a bonafide certificate?');
 b:=public.submit_ticket('74000000-0000-4000-8000-000000000001','How do I get a bonafide certificate?');
 if not (b->>'dispatch')::boolean or a->>'ticket_id'<>b->>'ticket_id' then raise exception 'pending replay not recoverable';end if;
 perform set_config('test.reliable_ticket',a->>'ticket_id',true);perform set_config('test.reliable_run',a->>'run_id',true);
 begin perform public.claim_automation_dispatch((a->>'run_id')::uuid);raise exception 'student claimed dispatch';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$declare r uuid:=current_setting('test.reliable_run')::uuid;begin
 if public.claim_automation_dispatch(r) is null then raise exception 'dispatch not claimed';end if;
 if public.claim_automation_dispatch(r) is not null then raise exception 'dispatch claimed twice';end if;
 perform public.complete_automation(r,jsonb_build_object('schema_version','1.0','ticket_id',current_setting('test.reliable_ticket'),'status','answered','category','certificates','message','sample','source',jsonb_build_object('id','SAMPLE-CERT-001')));
end $$;
set local role authenticated;
do $$declare t uuid:=current_setting('test.reliable_ticket')::uuid;a jsonb;b jsonb;begin
 a:=public.student_reply(t,'I still need help with my certificate.','75000000-0000-4000-8000-000000000001');
 b:=public.student_reply(t,'I still need help with my certificate.','75000000-0000-4000-8000-000000000001');
 if not (b->>'duplicate')::boolean then raise exception 'duplicate reply';end if;
 if not exists(select 1 from public.tickets where id=t and status='routed_to_staff' and department_id='certificates') then raise exception 'FAQ follow-up stranded';end if;
 begin insert into public.ticket_messages(ticket_id,author_id,kind,body) values(t,auth.uid(),'student','Bypass reply transaction');raise exception 'direct reply bypass';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"73000000-0000-4000-8000-000000000002"}',true);
do $$begin
 if exists(select 1 from public.ticket_message_page(current_setting('test.reliable_ticket')::uuid)) then raise exception 'message page ownership leak';end if;
 begin perform public.student_reply(current_setting('test.reliable_ticket')::uuid,'Foreign reply',gen_random_uuid());raise exception 'foreign reply accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
insert into public.ticket_messages(ticket_id,kind,body,created_at) select current_setting('test.reliable_ticket')::uuid,'system','Cursor fixture '||n,now()+interval '1 second' from generate_series(1,205)n;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"73000000-0000-4000-8000-000000000001"}',true);
do $$declare cursor_time timestamptz;cursor_id uuid;counted integer:=0;batch integer;begin
 loop
  select count(*),(array_agg(id order by created_at,id))[1],min(created_at) into batch,cursor_id,cursor_time from public.ticket_message_page(current_setting('test.reliable_ticket')::uuid,cursor_time,cursor_id,false,50);
  exit when batch=0;
  counted:=counted+batch;
  if counted>300 then raise exception 'cursor never terminates';end if;
 end loop;
 if counted<>208 then raise exception 'cursor skipped or duplicated messages: %',counted;end if;
end $$;
select public.submit_ticket('74000000-0000-4000-8000-000000000002','My tuition payment is missing from my record.');
reset role;
do $$declare t public.tickets;begin
 select * into t from public.tickets where client_request_id='74000000-0000-4000-8000-000000000002';
 perform public.complete_automation(t.active_run_id,jsonb_build_object('schema_version','1.0','ticket_id',t.id,'status','needs_clarification','category','fees','message','When did you make the payment?'));
end $$;
set local role authenticated;
do $$declare t public.tickets;r jsonb;q text;begin
 select * into t from public.tickets where client_request_id='74000000-0000-4000-8000-000000000002';
 r:=public.retry_ticket(t.id,'Yesterday');
 -- Runs remain service-only; inspect the classifier context after resetting role below.
end $$;
reset role;
do $$declare q text;begin
 select r.question into q from public.automation_runs r join public.tickets t on t.active_run_id=r.id where t.client_request_id='74000000-0000-4000-8000-000000000002';
 if position('tuition payment' in q)=0 or position('Yesterday' in q)=0 or position('When did you' in q)=0 or length(q)>4000 then raise exception 'clarification context lost';end if;
end $$;
do $$declare t public.tickets;r uuid;begin
 select * into t from public.tickets where client_request_id='74000000-0000-4000-8000-000000000002';r:=t.active_run_id;
 if public.claim_automation_dispatch(r) is null then raise exception 'pending recovery failed';end if;
 update public.automation_runs set dispatched_at=now()-interval '6 minutes' where id=r;
 if public.claim_automation_dispatch(r) is null then raise exception 'abandoned lease not recovered';end if;
 update public.automation_runs set dispatched_at=now()-interval '6 minutes' where id=r;
 perform public.claim_automation_dispatch(r);
 update public.automation_runs set dispatched_at=now()-interval '6 minutes' where id=r;
 if public.claim_automation_dispatch(r) is not null then raise exception 'dispatch budget unbounded';end if;
 if not exists(select 1 from public.tickets where id=t.id and status='automation_error') then raise exception 'exhaustion not actionable';end if;
end $$;
set local role authenticated;
select public.retry_ticket((select id from public.tickets where client_request_id='74000000-0000-4000-8000-000000000002'));
reset role;
do $$declare t public.tickets;begin
 select * into t from public.tickets where client_request_id='74000000-0000-4000-8000-000000000002';
 perform public.complete_automation(t.active_run_id,jsonb_build_object('schema_version','1.0','ticket_id',t.id,'status','needs_clarification','category','fees','message','Please explain the issue.'));
end $$;
set local role authenticated;
do $$declare t public.tickets;r jsonb;begin
 select * into t from public.tickets where client_request_id='74000000-0000-4000-8000-000000000002';
 r:=public.retry_ticket(t.id,'I still need a person to review this.');
 if not (r->>'escalated')::boolean or not exists(select 1 from public.tickets where id=t.id and status='routed_to_staff' and department_id='fees') then raise exception 'clarification limit stranded student';end if;
end $$;
reset role;
rollback;
select 'PASS: dispatch recovery, reply escalation/deduplication, cursor privacy/completeness and clarification context' as result;
