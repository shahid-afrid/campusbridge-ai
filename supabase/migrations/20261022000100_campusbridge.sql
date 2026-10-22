-- Initial CampusBridge schema. No real student records or staff accounts are seeded.
begin;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 display_name text not null default '' check (length(display_name) <= 100),
 role text not null default 'student' check (role in ('student','staff','admin')),
 created_at timestamptz not null default now()
);
create table public.departments (
 id text primary key check (id in ('exams','fees','certificates','hostels','placements','attendance','events','other')),
 name text not null check (length(name) between 1 and 100),
 active boolean not null default true
);
create table public.staff_department_memberships (
 staff_id uuid not null references public.profiles(id) on delete cascade,
 department_id text not null references public.departments(id),
 primary key (staff_id, department_id)
);
create table public.knowledge_articles (
 id text primary key,
 department_id text not null references public.departments(id),
 title text not null check (length(title) between 1 and 200),
 answer text not null check (length(answer) between 1 and 12000),
 source_url text,
 published boolean not null default false,
 sample_data boolean not null default true,
 reviewed_at timestamptz,
 created_at timestamptz not null default now()
);
create table public.tickets (
 id uuid primary key default gen_random_uuid(),
 student_id uuid not null references public.profiles(id) on delete cascade,
 question text not null check (length(btrim(question)) >= 5 and length(question) <= 4000),
 category text references public.departments(id),
 department_id text references public.departments(id),
 intent text check (length(intent) <= 200),
 summary text check (length(summary) <= 2000),
 status text not null default 'submitted' check (status in ('submitted','processing','answered','needs_clarification','routed_to_staff','in_progress','resolved','closed','automation_error')),
 assigned_to uuid references public.profiles(id) on delete set null,
 resolution text check (length(resolution) <= 12000),
 sample_data boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table public.ticket_messages (
 id uuid primary key default gen_random_uuid(),
 ticket_id uuid not null references public.tickets(id) on delete cascade,
 author_id uuid references public.profiles(id) on delete set null,
 kind text not null check (kind in ('student','staff','system')),
 body text not null check (length(btrim(body)) between 1 and 12000),
 created_at timestamptz not null default now()
);
create table public.automation_runs (
 id uuid primary key default gen_random_uuid(),
 ticket_id uuid not null references public.tickets(id) on delete cascade,
 attempt integer not null default 1 check (attempt between 1 and 3),
 state text not null default 'pending' check (state in ('pending','dispatched','running','completed','failed','retry_pending')),
 uipath_instance_id uuid unique,
 result jsonb check (result is null or jsonb_typeof(result) = 'object'),
 error_code text check (length(error_code) <= 100),
 created_at timestamptz not null default now(),
 completed_at timestamptz,
 unique(ticket_id,attempt)
);
create table public.audit_events (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references public.profiles(id) on delete set null,
 ticket_id uuid references public.tickets(id) on delete cascade,
 action text not null check (length(action) between 1 and 100),
 created_at timestamptz not null default now()
);
create index tickets_student_created on public.tickets(student_id,created_at desc);
create index tickets_department_status on public.tickets(department_id,status,created_at desc);
create index tickets_assigned on public.tickets(assigned_to) where assigned_to is not null;
create index messages_ticket_created on public.ticket_messages(ticket_id,created_at);
create index memberships_department on public.staff_department_memberships(department_id);
create index articles_department on public.knowledge_articles(department_id);
create index audit_ticket on public.audit_events(ticket_id);
create index audit_actor on public.audit_events(actor_id);

create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 -- Never read role or department permissions from user-editable signup metadata.
 insert into public.profiles(id) values (new.id);
 return new;
end $$;
revoke all on function private.handle_new_user() from public,anon,authenticated;
create trigger campusbridge_new_user after insert on auth.users
 for each row execute function private.handle_new_user();
insert into public.profiles(id) select id from auth.users on conflict do nothing;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where id=(select auth.uid()) and role='admin');
$$;
create function private.can_staff_department(department text) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.staff_department_memberships m
 join public.profiles p on p.id=m.staff_id
 where p.id=(select auth.uid()) and p.role='staff' and m.department_id=department);
$$;
revoke all on function private.is_admin(),private.can_staff_department(text) from public,anon;
grant execute on function private.is_admin(),private.can_staff_department(text) to authenticated;

create function private.touch_ticket() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
revoke all on function private.touch_ticket() from public,anon,authenticated;
create trigger campusbridge_ticket_updated before update on public.tickets
 for each row execute function private.touch_ticket();

alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.staff_department_memberships enable row level security;
alter table public.knowledge_articles enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.automation_runs enable row level security;
alter table public.audit_events enable row level security;

revoke all on public.profiles,public.departments,public.staff_department_memberships,
 public.knowledge_articles,public.tickets,public.ticket_messages,public.automation_runs,public.audit_events
 from public,anon,authenticated;
grant select on public.profiles,public.departments,public.staff_department_memberships,
 public.knowledge_articles,public.tickets,public.ticket_messages to authenticated;
grant update(display_name) on public.profiles to authenticated;
grant insert(student_id,question) on public.tickets to authenticated;
grant insert(ticket_id,author_id,kind,body) on public.ticket_messages to authenticated;
grant all on public.profiles,public.departments,public.staff_department_memberships,
 public.knowledge_articles,public.tickets,public.ticket_messages,public.automation_runs,public.audit_events to service_role;

create policy profiles_read on public.profiles for select to authenticated
 using (id=(select auth.uid()) or (select private.is_admin()));
create policy profiles_update_name on public.profiles for update to authenticated
 using (id=(select auth.uid())) with check (id=(select auth.uid()));
create policy departments_read on public.departments for select to authenticated
 using (active or (select private.is_admin()));
create policy memberships_read on public.staff_department_memberships for select to authenticated
 using (staff_id=(select auth.uid()) or (select private.is_admin()));
create policy articles_read on public.knowledge_articles for select to authenticated
 using (published or (select private.is_admin()));
create policy tickets_read on public.tickets for select to authenticated
 using (student_id=(select auth.uid()) or private.can_staff_department(department_id) or (select private.is_admin()));
create policy tickets_create on public.tickets for insert to authenticated
 with check (student_id=(select auth.uid()) and status='submitted');
create policy messages_read on public.ticket_messages for select to authenticated
 using (exists(select 1 from public.tickets t where t.id=ticket_id));
create policy messages_create on public.ticket_messages for insert to authenticated
 with check (author_id=(select auth.uid()) and exists (
 select 1 from public.tickets t where t.id=ticket_id and t.status not in ('closed','resolved') and (
 (kind='student' and t.student_id=(select auth.uid())) or
 (kind='staff' and (private.can_staff_department(t.department_id) or (select private.is_admin())))
 )));
-- State changes, role assignments, automation and audits use authorized server code.
-- No browser grants or policies permit these writes.

insert into public.departments(id,name) values
 ('exams','Examinations Office'),('fees','Fees Office'),('certificates','Student Services'),
 ('hostels','Hostel Office'),('placements','Placement Cell'),('attendance','Academic Office'),
 ('events','Events Office'),('other','General Support');
insert into public.knowledge_articles(id,department_id,title,answer,published,sample_data,reviewed_at) values
 ('SAMPLE-CERT-001','certificates','Sample bonafide certificate procedure',
 'DEMO POLICY: Submit a bonafide certificate request to Student Services with the purpose of the certificate. Staff will confirm the required documents and next steps. This sample does not specify fees or processing times.',true,true,now()),
 ('SAMPLE-HOSTEL-001','hostels','Sample hostel maintenance procedure',
 'DEMO POLICY: Report the maintenance issue to the Hostel Office with the building, room and a short description. For an immediate safety hazard, contact campus security or local emergency services directly.',true,true,now());

alter publication supabase_realtime add table public.tickets,public.ticket_messages;
commit;
