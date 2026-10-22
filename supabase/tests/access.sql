-- Synthetic identities and records exist only inside this rolled-back transaction.
begin;
insert into auth.users (id, email, raw_user_meta_data) values
 ('10000000-0000-4000-8000-000000000001','student-a@example.invalid','{"role":"admin"}'),
 ('10000000-0000-4000-8000-000000000002','student-b@example.invalid','{}'),
 ('10000000-0000-4000-8000-000000000003','staff@example.invalid','{}');
update public.profiles set role = 'staff' where id = '10000000-0000-4000-8000-000000000003';
insert into public.staff_department_memberships (staff_id, department_id)
 values ('10000000-0000-4000-8000-000000000003','fees');
insert into public.tickets (id,student_id,question,department_id,status) values
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','My payment receipt is missing.','fees','routed_to_staff'),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','My certificate needs a correction.','certificates','routed_to_staff');

set local role authenticated;
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}';
do $$
begin
 if (select role from public.profiles where id=auth.uid()) <> 'student' then raise exception 'FAIL: signup role escalation'; end if;
 if (select count(*) from public.tickets) <> 1 then raise exception 'FAIL: student ticket isolation'; end if;
 if (select count(*) from public.profiles) <> 1 then raise exception 'FAIL: profile isolation'; end if;
 begin
  update public.profiles set role='admin' where id=auth.uid();
  raise exception 'FAIL: student changed role';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.tickets (student_id,question) values ('10000000-0000-4000-8000-000000000002','Forged ticket owner');
  raise exception 'FAIL: forged owner accepted';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.tickets (student_id,question,status) values (auth.uid(),'Forged ticket status','resolved');
  raise exception 'FAIL: student set ticket state';
 exception when insufficient_privilege then null; end;
 begin
  update public.tickets set status='resolved';
  raise exception 'FAIL: student updated state';
 exception when insufficient_privilege then null; end;
 begin
  select * from public.automation_runs;
  raise exception 'FAIL: client accessed automation internals';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.staff_department_memberships values (auth.uid(),'fees');
  raise exception 'FAIL: self-assigned department';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.tickets (student_id,question) values (auth.uid(),'x');
  raise exception 'FAIL: short question accepted';
 exception when check_violation then null; end;
end $$;
insert into public.tickets(student_id,question) values (auth.uid(),'How do I obtain a bonafide certificate?');
insert into public.ticket_messages(ticket_id,author_id,kind,body)
 values ('20000000-0000-4000-8000-000000000001',auth.uid(),'student','Please check the receipt.');
do $$ begin
 begin
  insert into public.ticket_messages(ticket_id,author_id,kind,body)
   values ('20000000-0000-4000-8000-000000000002',auth.uid(),'student','Cross-account reply');
  raise exception 'FAIL: cross-account message';
 exception when insufficient_privilege then null; end;
 begin
  insert into public.ticket_messages(ticket_id,author_id,kind,body)
   values ('20000000-0000-4000-8000-000000000001',auth.uid(),'staff','Impersonating staff');
  raise exception 'FAIL: staff impersonation';
 exception when insufficient_privilege then null; end;
end $$;

set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}';
do $$ begin
 if (select count(*) from public.tickets) <> 1 then raise exception 'FAIL: staff department isolation'; end if;
 if (select count(*) from public.ticket_messages) <> 1 then raise exception 'FAIL: staff cannot read authorized reply'; end if;
end $$;
insert into public.ticket_messages(ticket_id,author_id,kind,body)
 values ('20000000-0000-4000-8000-000000000001',auth.uid(),'staff','We will review your receipt.');
set local request.jwt.claims = '{"sub":"10000000-0000-4000-8000-000000000002","role":"authenticated"}';
do $$ begin
 if (select count(*) from public.ticket_messages) <> 0 then raise exception 'FAIL: cross-account message visibility'; end if;
end $$;

set local role anon;
do $$ begin
 begin
  select * from public.tickets;
  raise exception 'FAIL: anonymous ticket access';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;
select 'PASS: signup defaults, owner isolation, department isolation, permitted writes, denied impersonation/escalation, anonymous denial; fixtures rolled back' as access_tests;
