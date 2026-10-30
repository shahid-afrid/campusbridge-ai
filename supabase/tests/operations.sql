-- Run after both migrations. Every fixture is rolled back.
begin;
insert into auth.users(id,email,raw_user_meta_data) values
 ('11000000-0000-4000-8000-000000000001','operations-student@example.invalid','{}'),
 ('11000000-0000-4000-8000-000000000002','operations-other@example.invalid','{}'),
 ('11000000-0000-4000-8000-000000000003','operations-staff@example.invalid','{}');
update public.profiles set role='staff' where id='11000000-0000-4000-8000-000000000003';
insert into public.staff_department_memberships values('11000000-0000-4000-8000-000000000003','fees');
set local role authenticated;
set local request.jwt.claims='{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ declare first_result jsonb; second_result jsonb; begin
 first_result:=public.submit_ticket('41000000-0000-4000-8000-000000000001','How do I apply for a bonafide certificate?');
 second_result:=public.submit_ticket('41000000-0000-4000-8000-000000000001','How do I apply for a bonafide certificate?');
 if first_result->>'ticket_id'<>second_result->>'ticket_id' or second_result->>'dispatch'<>'true' then raise exception 'FAIL pending dispatch recovery'; end if;
 if (select count(*) from public.tickets)<>1 then raise exception 'FAIL duplicate ticket'; end if;
 begin perform public.submit_ticket('41000000-0000-4000-8000-000000000001','A different question');raise exception 'FAIL reused key changed payload';exception when invalid_parameter_value then null;end;
 begin perform public.retry_ticket((first_result->>'ticket_id')::uuid);raise exception 'FAIL retried live run';exception when invalid_parameter_value then null;end;
 begin insert into public.tickets(student_id,question) values(auth.uid(),'Bypass the rate limit');raise exception 'FAIL direct insert allowed';exception when insufficient_privilege then null;end;
 begin perform public.complete_automation((first_result->>'run_id')::uuid,'{}');raise exception 'FAIL student applied callback';exception when insufficient_privilege then null;end;
 begin perform public.admin_save_article('SAMPLE-CERT-001','Forged title','Forged answer','certificates',true);raise exception 'FAIL student published article';exception when insufficient_privilege then null;end;
end $$;
set local request.jwt.claims='{"sub":"11000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if (select count(*) from public.tickets)<>0 then raise exception 'FAIL ticket isolation'; end if;
end $$;
reset role;
-- Service callback is bound to the ticket; approved answer is loaded from DB.
do $$ declare t public.tickets; outcome text; payload jsonb; begin
 select * into t from public.tickets where client_request_id='41000000-0000-4000-8000-000000000001';
 begin perform public.complete_automation(t.active_run_id,jsonb_build_object('schema_version','1.0','ticket_id','wrong','status','answered','category','certificates','message','invented','source',jsonb_build_object('id','SAMPLE-CERT-001')));raise exception 'FAIL mismatched callback accepted';exception when invalid_parameter_value then null;end;
 payload:=jsonb_build_object('schema_version','1.0','ticket_id',t.id,'status','answered','category','certificates','message','INVENTED POLICY SHOULD NOT BE SAVED AS THE ANSWER','source',jsonb_build_object('id','SAMPLE-CERT-001'));
 outcome:=public.complete_automation(t.active_run_id,payload);
 if outcome<>'applied' then raise exception 'FAIL callback did not apply';end if;
 if (select resolution from public.tickets where id=t.id)<>(select answer from public.knowledge_articles where id='SAMPLE-CERT-001') then raise exception 'FAIL answer was not authoritative';end if;
 outcome:=public.complete_automation(t.active_run_id,payload);
 if outcome<>'duplicate' or (select count(*) from public.ticket_messages where ticket_id=t.id)<>1 then raise exception 'FAIL duplicate callback created messages';end if;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated"}';
select public.submit_ticket('41000000-0000-4000-8000-000000000002','My fee receipt is missing.');
reset role;
update public.automation_runs set created_at=now()-interval '6 minutes' where ticket_id=(select id from public.tickets where client_request_id='41000000-0000-4000-8000-000000000002');
set local role authenticated;
set local request.jwt.claims='{"sub":"11000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$ declare t public.tickets; begin
 select * into t from public.tickets where client_request_id='41000000-0000-4000-8000-000000000002';
 perform public.retry_ticket(t.id);
 begin perform public.staff_update_ticket(t.id,'resolved','I am impersonating a staff member.');raise exception 'FAIL student staff update';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ declare t public.tickets; old_run uuid; outcome text; begin
 select * into t from public.tickets where client_request_id='41000000-0000-4000-8000-000000000002';
 select id into old_run from public.automation_runs where ticket_id=t.id and attempt=1;
 outcome:=public.complete_automation(old_run,jsonb_build_object('schema_version','1.0','ticket_id',t.id,'status','referral_prepared','category','fees','message','late result'));
 if outcome<>'stale' then raise exception 'FAIL old run overwrote retry';end if;
 perform public.complete_automation(t.active_run_id,jsonb_build_object('schema_version','1.0','ticket_id',t.id,'status','referral_prepared','category','fees','message','route'));
 if (select status from public.tickets where id=t.id)<>'routed_to_staff' then raise exception 'FAIL referral did not persist';end if;
end $$;
set local role authenticated;
set local request.jwt.claims='{"sub":"11000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$ declare t public.tickets; begin
 if (select count(*) from public.tickets)<>1 then raise exception 'FAIL staff department scope';end if;
 select * into t from public.tickets;
 begin perform public.staff_update_ticket(t.id,'closed','Premature closing');raise exception 'FAIL invalid transition';exception when invalid_parameter_value then null;end;
 perform public.staff_update_ticket(t.id,'in_progress','Checking this demo request.');
 perform public.staff_update_ticket(t.id,'resolved','Your demo request has been reviewed.');
 if (select assigned_to from public.tickets where id=t.id)<>auth.uid() then raise exception 'FAIL assignment';end if;
 perform public.staff_update_ticket(t.id,'closed','Case closed after resolution.');
end $$;
reset role;
insert into public.tickets(student_id,question)
 select '11000000-0000-4000-8000-000000000002','Rate limit fixture question '||n from generate_series(1,10) n;
set local role authenticated;
set local request.jwt.claims='{"sub":"11000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 begin perform public.submit_ticket('41000000-0000-4000-8000-000000000003','Exceed rate limit');raise exception 'FAIL rate limit';exception when raise_exception then if sqlerrm<>'RATE_LIMIT' then raise;end if;end;
end $$;
set local role anon;
do $$ begin
 begin perform public.submit_ticket('41000000-0000-4000-8000-000000000004','Anonymous submission');raise exception 'FAIL anonymous submission';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
select 'PASS: idempotency, rate limit, callback binding, approved answers, duplicate/stale callbacks, retries, staff transitions and authorization; fixtures rolled back' as operation_tests;
