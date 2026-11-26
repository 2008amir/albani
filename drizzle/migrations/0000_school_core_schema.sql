
create type public.app_role as enum ('admin','headmaster','teacher','student');
create type public.department as enum ('islamiyya','tahfiz','extra');
create type public.account_status as enum ('active','suspended','graduated');

-- PROFILES & ROLES
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  username text unique,
  status public.account_status not null default 'active',
  must_change_password boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique(user_id, role)
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.user_roles where user_id=_user_id and role=_role)
$$;

create table public.headmaster_permissions (
  module text not null,
  action text not null check (action in ('view','add','edit','delete','publish','verify')),
  allowed boolean not null default true,
  updated_at timestamptz not null default now(),
  primary key(module, action)
);
grant select on public.headmaster_permissions to authenticated;
grant all on public.headmaster_permissions to service_role;
alter table public.headmaster_permissions enable row level security;

create or replace function public.can(_uid uuid, _module text, _action text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(_uid,'admin') or (
    public.has_role(_uid,'headmaster')
    and exists(select 1 from public.profiles p where p.id=_uid and p.status='active')
    and coalesce((select allowed from public.headmaster_permissions where module=_module and action=_action), false))
$$;
create or replace function public.is_staff(_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(_uid,'admin') or public.has_role(_uid,'headmaster')
$$;

insert into public.headmaster_permissions(module, action)
select m, a from unnest(array['dashboard','teachers','students','results','fees','registration_fees','contacts','suggestions','staff','gallery','programmes','news','academic_years']) m,
unnest(array['view','add','edit','delete','publish','verify']) a;

create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.is_staff(auth.uid()) or public.has_role(auth.uid(),'teacher'));
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "roles read" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(),'admin'));
create policy "perm read" on public.headmaster_permissions for select to authenticated using (public.is_staff(auth.uid()));
create policy "perm admin write" on public.headmaster_permissions for update to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
grant update on public.headmaster_permissions to authenticated;

-- prevent users from changing their own status
create or replace function public.protect_profile() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is not null and not public.is_staff(auth.uid()) then
    new.status := old.status; new.username := old.username; new.email := old.email;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger trg_protect_profile before update on public.profiles for each row execute function public.protect_profile();

-- new auth user => profile + default student role
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id, full_name, email, username, must_change_password)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), new.email,
          nullif(new.raw_user_meta_data->>'username',''),
          coalesce((new.raw_user_meta_data->>'must_change_password')::boolean,false))
  on conflict (id) do nothing;
  insert into public.user_roles(user_id, role)
  values (new.id, coalesce(nullif(new.raw_app_meta_data->>'initial_role','')::public.app_role,'student'))
  on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- AUDIT
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  table_name text not null,
  record_id text,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);
create index on public.audit_logs(created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;
create policy "admin reads audit" on public.audit_logs for select to authenticated using (public.has_role(auth.uid(),'admin'));

create or replace function public.audit_trigger() returns trigger language plpgsql security definer set search_path=public as $$
declare rid text;
begin
  if tg_op='DELETE' then rid := (to_jsonb(old)->>'id'); else rid := (to_jsonb(new)->>'id'); end if;
  insert into public.audit_logs(actor_id, action, table_name, record_id, old_value, new_value)
  values (auth.uid(), lower(tg_op), tg_table_name, rid,
    case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end,
    case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end);
  return coalesce(new, old);
end $$;

-- ACADEMIC
create table public.academic_years (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  code char(2) not null check (code ~ '^[0-9]{2}$'),
  sort_order int not null default 0,
  is_current boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  department public.department not null,
  academic_year_id uuid references public.academic_years(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(name, department, academic_year_id)
);
create table public.teachers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique,
  full_name text not null,
  username text not null unique,
  email text not null unique,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.teacher_departments (
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  department public.department not null,
  primary key(teacher_id, department)
);
create table public.teacher_assignments (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references public.teachers(id) on delete cascade,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  academic_year_id uuid not null references public.academic_years(id) on delete cascade,
  unique(teacher_id, subject_id, academic_year_id)
);
create table public.students (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique,
  reg_no text not null unique,
  first_name text not null,
  second_name text not null,
  other_name text,
  department public.department not null,
  academic_year_id uuid not null references public.academic_years(id),
  phone text,
  status public.account_status not null default 'active',
  registration_verified boolean not null default false,
  enrolled_at timestamptz not null default now(),
  graduated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.students(department, academic_year_id);
create index on public.students(status);
create table public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  academic_year_id uuid not null references public.academic_years(id),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create table public.reg_sequences (
  department public.department not null,
  year_code char(2) not null,
  last_value int not null default 0,
  primary key(department, year_code)
);

create or replace function public.my_teacher_id() returns uuid language sql stable security definer set search_path=public as $$
  select t.id from public.teachers t join public.profiles p on p.id=t.user_id where t.user_id=auth.uid() and t.active and p.status='active'
$$;
create or replace function public.teacher_has_dept(_d public.department) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from public.teacher_departments where teacher_id=public.my_teacher_id() and department=_d)
$$;
create or replace function public.my_student_id() returns uuid language sql stable security definer set search_path=public as $$
  select s.id from public.students s where s.user_id=auth.uid() and s.status='active'
$$;

grant select on public.academic_years, public.subjects, public.teachers, public.teacher_departments, public.teacher_assignments, public.students, public.student_enrollments to authenticated;
grant insert, update, delete on public.academic_years, public.subjects, public.teacher_departments, public.teacher_assignments to authenticated;
grant update on public.students, public.teachers to authenticated;
grant all on public.academic_years, public.subjects, public.teachers, public.teacher_departments, public.teacher_assignments, public.students, public.student_enrollments, public.reg_sequences to service_role;
alter table public.academic_years enable row level security;
alter table public.subjects enable row level security;
alter table public.teachers enable row level security;
alter table public.teacher_departments enable row level security;
alter table public.teacher_assignments enable row level security;
alter table public.students enable row level security;
alter table public.student_enrollments enable row level security;
alter table public.reg_sequences enable row level security;

create policy "years read" on public.academic_years for select to authenticated using (true);
create policy "years write" on public.academic_years for all to authenticated using (public.can(auth.uid(),'academic_years','edit')) with check (public.can(auth.uid(),'academic_years','edit'));
create policy "subjects read" on public.subjects for select to authenticated using (true);
create policy "subjects write" on public.subjects for all to authenticated using (public.can(auth.uid(),'teachers','edit')) with check (public.can(auth.uid(),'teachers','edit'));
create policy "teachers read" on public.teachers for select to authenticated using (public.can(auth.uid(),'teachers','view') or user_id=auth.uid());
create policy "teachers update" on public.teachers for update to authenticated using (public.can(auth.uid(),'teachers','edit'));
create policy "tdept read" on public.teacher_departments for select to authenticated using (public.can(auth.uid(),'teachers','view') or teacher_id=public.my_teacher_id());
create policy "tdept write" on public.teacher_departments for all to authenticated using (public.can(auth.uid(),'teachers','edit')) with check (public.can(auth.uid(),'teachers','edit'));
create policy "tassign read" on public.teacher_assignments for select to authenticated using (public.can(auth.uid(),'teachers','view') or teacher_id=public.my_teacher_id());
create policy "tassign write" on public.teacher_assignments for all to authenticated using (public.can(auth.uid(),'teachers','edit')) with check (public.can(auth.uid(),'teachers','edit'));
create policy "students read" on public.students for select to authenticated using (
  public.can(auth.uid(),'students','view') or id=public.my_student_id()
  or (status='active' and exists(select 1 from public.teacher_assignments ta where ta.teacher_id=public.my_teacher_id() and ta.academic_year_id=students.academic_year_id and public.teacher_has_dept(students.department))));
create policy "students update" on public.students for update to authenticated using (public.can(auth.uid(),'students','edit'));
create policy "enroll read" on public.student_enrollments for select to authenticated using (public.can(auth.uid(),'students','view') or student_id=public.my_student_id());

create trigger audit_students after insert or update or delete on public.students for each row execute function public.audit_trigger();
create trigger audit_teachers after insert or update or delete on public.teachers for each row execute function public.audit_trigger();
create trigger audit_years after insert or update or delete on public.academic_years for each row execute function public.audit_trigger();

-- registration number generation (row-locked, concurrency safe)
create or replace function public.next_reg_no(_dept public.department, _year uuid) returns text
language plpgsql security definer set search_path=public as $$
declare yc char(2); n int; prefix text;
begin
  select code into yc from public.academic_years where id=_year;
  if yc is null then raise exception 'Academic year not found'; end if;
  insert into public.reg_sequences(department, year_code, last_value) values (_dept, yc, 1)
  on conflict (department, year_code) do update set last_value = reg_sequences.last_value + 1
  returning last_value into n;
  prefix := case _dept when 'extra' then 'MAKE' when 'islamiyya' then 'MAKI' else 'MAKT' end;
  return prefix || yc || lpad(n::text, 4, '0');
end $$;
revoke execute on function public.next_reg_no(public.department, uuid) from public, anon, authenticated;
grant execute on function public.next_reg_no(public.department, uuid) to service_role;

create or replace function public.promote_student(_student uuid, _year uuid) returns void
language plpgsql security definer set search_path=public as $$
begin
  if not public.can(auth.uid(),'students','edit') then raise exception 'Not authorized'; end if;
  update public.student_enrollments set ended_at=now() where student_id=_student and ended_at is null;
  insert into public.student_enrollments(student_id, academic_year_id) values (_student, _year);
  update public.students set academic_year_id=_year, updated_at=now() where id=_student;
end $$;

-- EXAMS & RESULTS
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  department public.department not null,
  academic_year_id uuid not null references public.academic_years(id),
  ca_max numeric(5,2) not null default 40 check (ca_max >= 0),
  exam_max numeric(5,2) not null default 60 check (exam_max >= 0),
  exam_date date not null default current_date,
  status text not null default 'open' check (status in ('open','published')),
  published_at timestamptz,
  published_by uuid,
  created_by uuid,
  created_at timestamptz not null default now()
);
create index on public.exams(department, academic_year_id, created_at desc);
create table public.result_items (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.students(id),
  subject_id uuid not null references public.subjects(id),
  teacher_id uuid references public.teachers(id),
  ca numeric(5,2) check (ca >= 0),
  exam numeric(5,2) check (exam >= 0),
  total numeric(6,2) generated always as (coalesce(ca,0)+coalesce(exam,0)) stored,
  grade text,
  subject_position int,
  status text not null default 'draft' check (status in ('draft','submitted','returned','approved')),
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique(exam_id, student_id, subject_id)
);
create table public.results (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.students(id),
  total numeric(8,2) not null,
  average numeric(6,2) not null,
  position int not null,
  subjects_count int not null,
  published_at timestamptz not null default now(),
  unique(exam_id, student_id)
);
create table public.result_amendments (
  id uuid primary key default gen_random_uuid(),
  result_item_id uuid not null references public.result_items(id) on delete cascade,
  old_ca numeric, old_exam numeric, new_ca numeric, new_exam numeric,
  reason text not null,
  amended_by uuid not null,
  created_at timestamptz not null default now()
);

create or replace function public.grade_for(_score numeric) returns text language sql immutable as $$
  select case when _score >= 70 then 'A' when _score >= 60 then 'B' when _score >= 50 then 'C'
    when _score >= 45 then 'D' when _score >= 40 then 'E' else 'F' end
$$;

create or replace function public.result_item_guard() returns trigger language plpgsql security definer set search_path=public as $$
declare ex public.exams; st public.students; sub public.subjects; tid uuid;
begin
  select * into ex from public.exams where id=new.exam_id;
  if ex.status='published' and current_setting('app.amend', true) is distinct from 'on' then
    raise exception 'Results for this exam are published and cannot be edited';
  end if;
  if new.ca is not null and new.ca > ex.ca_max then raise exception 'CA cannot exceed %', ex.ca_max; end if;
  if new.exam is not null and new.exam > ex.exam_max then raise exception 'Exam cannot exceed %', ex.exam_max; end if;
  select * into st from public.students where id=new.student_id;
  select * into sub from public.subjects where id=new.subject_id;
  if st.department<>ex.department or st.academic_year_id<>ex.academic_year_id or sub.department<>ex.department then
    raise exception 'Student or subject does not belong to this exam';
  end if;
  if not public.is_staff(auth.uid()) then
    tid := public.my_teacher_id();
    if tid is null or not exists(select 1 from public.teacher_assignments where teacher_id=tid and subject_id=new.subject_id and academic_year_id=ex.academic_year_id)
       or not public.teacher_has_dept(ex.department) then
      raise exception 'You are not assigned to this subject';
    end if;
    new.teacher_id := tid;
    if tg_op='UPDATE' and old.status='approved' then raise exception 'Approved entries cannot be changed'; end if;
    if new.status not in ('draft','submitted') then new.status := 'draft'; end if;
  end if;
  new.grade := public.grade_for(coalesce(new.ca,0)+coalesce(new.exam,0));
  if new.status='submitted' and (new.ca is null or new.exam is null) then raise exception 'CA and Exam are required to submit'; end if;
  if new.status='submitted' and (tg_op='INSERT' or old.status<>'submitted') then new.submitted_at := now(); end if;
  new.updated_at := now();
  return new;
end $$;
create trigger trg_result_item_guard before insert or update on public.result_items for each row execute function public.result_item_guard();
create trigger audit_result_items after update or delete on public.result_items for each row execute function public.audit_trigger();
create trigger audit_exams after insert or update or delete on public.exams for each row execute function public.audit_trigger();

grant select, insert, update on public.exams to authenticated;
grant delete on public.exams to authenticated;
grant select, insert, update on public.result_items to authenticated;
grant select on public.results, public.result_amendments to authenticated;
grant all on public.exams, public.result_items, public.results, public.result_amendments to service_role;
alter table public.exams enable row level security;
alter table public.result_items enable row level security;
alter table public.results enable row level security;
alter table public.result_amendments enable row level security;

create policy "exams read" on public.exams for select to authenticated using (
  public.can(auth.uid(),'results','view') or public.teacher_has_dept(department)
  or (status='published' and exists(select 1 from public.results r where r.exam_id=exams.id and r.student_id=public.my_student_id())));
create policy "exams create" on public.exams for insert to authenticated with check (status='open' and (public.can(auth.uid(),'results','add') or public.teacher_has_dept(department)));
create policy "exams update" on public.exams for update to authenticated using (public.can(auth.uid(),'results','edit') and status='open');
create policy "exams delete" on public.exams for delete to authenticated using (public.can(auth.uid(),'results','delete') and status='open');
create policy "items read" on public.result_items for select to authenticated using (
  public.can(auth.uid(),'results','view') or teacher_id=public.my_teacher_id()
  or exists(select 1 from public.teacher_assignments ta join public.exams e on e.id=result_items.exam_id where ta.teacher_id=public.my_teacher_id() and ta.subject_id=result_items.subject_id and ta.academic_year_id=e.academic_year_id)
  or (student_id=public.my_student_id() and exists(select 1 from public.exams e where e.id=exam_id and e.status='published')));
create policy "items insert" on public.result_items for insert to authenticated with check (public.can(auth.uid(),'results','edit') or public.my_teacher_id() is not null);
create policy "items update" on public.result_items for update to authenticated using (public.can(auth.uid(),'results','edit') or teacher_id=public.my_teacher_id());
create policy "results read" on public.results for select to authenticated using (public.can(auth.uid(),'results','view') or student_id=public.my_student_id());
create policy "amend read" on public.result_amendments for select to authenticated using (public.can(auth.uid(),'results','view'));

-- completeness check
create or replace function public.exam_completeness(_exam uuid)
returns table(required int, submitted int, missing int) language sql stable security definer set search_path=public as $$
  with e as (select * from public.exams where id=_exam),
  req as (
    select s.id sid, sub.id subid from e
    join public.students s on s.department=e.department and s.academic_year_id=e.academic_year_id and s.status='active'
    join public.subjects sub on sub.department=e.department and (sub.academic_year_id is null or sub.academic_year_id=e.academic_year_id)),
  done as (select r.* from req r join public.result_items ri on ri.exam_id=_exam and ri.student_id=r.sid and ri.subject_id=r.subid and ri.status in ('submitted','approved'))
  select (select count(*)::int from req), (select count(*)::int from done), (select count(*)::int from req) - (select count(*)::int from done)
$$;

create or replace function public.publish_exam(_exam uuid) returns int
language plpgsql security definer set search_path=public as $$
declare c record; n int;
begin
  if not public.can(auth.uid(),'results','publish') then raise exception 'Not authorized to publish results'; end if;
  perform 1 from public.exams where id=_exam and status='open' for update;
  if not found then raise exception 'Exam not found or already published'; end if;
  select * into c from public.exam_completeness(_exam);
  if c.required = 0 then raise exception 'No students or subjects are configured for this exam'; end if;
  if c.missing > 0 then raise exception '% of % required subject results are not yet submitted', c.missing, c.required; end if;
  update public.result_items set status='approved' where exam_id=_exam;
  update public.result_items ri set subject_position = x.pos from (
    select id, rank() over (partition by subject_id order by total desc) pos from public.result_items where exam_id=_exam) x
  where ri.id=x.id;
  insert into public.results(exam_id, student_id, total, average, position, subjects_count)
  select _exam, student_id, sum(total), round(avg(total),2), rank() over (order by sum(total) desc), count(*)
  from public.result_items where exam_id=_exam group by student_id;
  get diagnostics n = row_count;
  update public.exams set status='published', published_at=now(), published_by=auth.uid() where id=_exam;
  insert into public.notifications(user_id, title, body, link)
  select s.user_id, 'Result published', e.name || ' results are now available.', '/app/student/results'
  from public.results r join public.students s on s.id=r.student_id join public.exams e on e.id=r.exam_id
  where r.exam_id=_exam and s.user_id is not null;
  return n;
end $$;

-- FEES
create table public.fee_configs (
  id uuid primary key default gen_random_uuid(),
  department public.department not null,
  kind text not null check (kind in ('registration','school')),
  amount numeric(12,2) not null default 0 check (amount >= 0),
  duration_days int not null default 30 check (duration_days > 0),
  updated_at timestamptz not null default now(),
  unique(department, kind)
);
insert into public.fee_configs(department, kind) select d, k from unnest(enum_range(null::public.department)) d, unnest(array['registration','school']) k;

create table public.payment_accounts (
  id int primary key default 1 check (id = 1),
  bank_name text not null default '',
  account_name text not null default '',
  account_number text not null default '',
  updated_at timestamptz not null default now()
);
insert into public.payment_accounts(id) values (1);

create table public.fee_periods (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id),
  period_start date not null,
  period_end date not null,
  amount_due numeric(12,2) not null,
  amount_paid numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  unique(student_id, period_start)
);
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id),
  kind text not null check (kind in ('registration','school')),
  department public.department not null,
  amount numeric(12,2) not null check (amount > 0),
  proof_path text not null,
  status text not null default 'awaiting' check (status in ('awaiting','verified','not_received')),
  submitted_at timestamptz not null default now(),
  verified_at timestamptz,
  verified_by uuid,
  note text
);
create unique index one_awaiting_payment on public.payments(student_id, kind) where status='awaiting';
create table public.payment_allocations (
  id uuid primary key default gen_random_uuid(),
  payment_id uuid not null references public.payments(id),
  fee_period_id uuid not null references public.fee_periods(id),
  amount numeric(12,2) not null check (amount > 0)
);
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id),
  sent_by uuid,
  channel text not null,
  delivery_status text not null,
  error text,
  sent_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique(student_id, channel, sent_on)
);

grant select on public.fee_configs, public.payment_accounts, public.fee_periods, public.payments, public.payment_allocations, public.reminders to authenticated;
grant update on public.fee_configs, public.payment_accounts to authenticated;
grant insert on public.payments to authenticated;
grant all on public.fee_configs, public.payment_accounts, public.fee_periods, public.payments, public.payment_allocations, public.reminders to service_role;
alter table public.fee_configs enable row level security;
alter table public.payment_accounts enable row level security;
alter table public.fee_periods enable row level security;
alter table public.payments enable row level security;
alter table public.payment_allocations enable row level security;
alter table public.reminders enable row level security;
create policy "fees read" on public.fee_configs for select to authenticated using (true);
create policy "fees write" on public.fee_configs for update to authenticated using (public.can(auth.uid(),'registration_fees','edit'));
create policy "acct read" on public.payment_accounts for select to authenticated using (true);
create policy "acct write" on public.payment_accounts for update to authenticated using (public.can(auth.uid(),'registration_fees','edit'));
create policy "periods read" on public.fee_periods for select to authenticated using (public.can(auth.uid(),'fees','view') or student_id=public.my_student_id());
create policy "payments read" on public.payments for select to authenticated using (public.can(auth.uid(),'fees','view') or public.can(auth.uid(),'registration_fees','view') or student_id=public.my_student_id());
create policy "payments submit" on public.payments for insert to authenticated with check (student_id=public.my_student_id() and status='awaiting' and verified_at is null);
create policy "alloc read" on public.payment_allocations for select to authenticated using (public.can(auth.uid(),'fees','view') or exists(select 1 from public.payments p where p.id=payment_id and p.student_id=public.my_student_id()));
create policy "rem read" on public.reminders for select to authenticated using (public.can(auth.uid(),'fees','view'));
create trigger audit_payments after insert or update on public.payments for each row execute function public.audit_trigger();
create trigger audit_fee_configs after update on public.fee_configs for each row execute function public.audit_trigger();
create trigger audit_payment_accounts after update on public.payment_accounts for each row execute function public.audit_trigger();

create or replace function public.payment_defaults() returns trigger language plpgsql security definer set search_path=public as $$
begin
  select department into new.department from public.students where id=new.student_id;
  new.submitted_at := now();
  return new;
end $$;
create trigger trg_payment_defaults before insert on public.payments for each row execute function public.payment_defaults();

-- generate monthly ledger periods from enrolment up to today
create or replace function public.ensure_fee_periods(_student uuid) returns void
language plpgsql security definer set search_path=public as $$
declare s public.students; cfg public.fee_configs; d date; last_end date;
begin
  select * into s from public.students where id=_student;
  if s.id is null or s.status<>'active' then return; end if;
  select * into cfg from public.fee_configs where department=s.department and kind='school';
  if cfg.amount <= 0 then return; end if;
  select max(period_end) into last_end from public.fee_periods where student_id=_student;
  d := coalesce(last_end, s.enrolled_at::date);
  while d <= current_date loop
    insert into public.fee_periods(student_id, period_start, period_end, amount_due)
    values (_student, d, d + cfg.duration_days, cfg.amount) on conflict do nothing;
    d := d + cfg.duration_days;
  end loop;
end $$;

create or replace function public.refresh_my_fees() returns void language plpgsql security definer set search_path=public as $$
begin perform public.ensure_fee_periods(public.my_student_id()); end $$;
create or replace function public.refresh_all_fees() returns void language plpgsql security definer set search_path=public as $$
declare r record;
begin
  if not public.can(auth.uid(),'fees','view') then raise exception 'Not authorized'; end if;
  for r in select id from public.students where status='active' loop perform public.ensure_fee_periods(r.id); end loop;
end $$;

create or replace function public.verify_payment(_payment uuid) returns void
language plpgsql security definer set search_path=public as $$
declare p public.payments; remaining numeric; fp record; take numeric; uid uuid;
begin
  select * into p from public.payments where id=_payment for update;
  if p.id is null then raise exception 'Payment not found'; end if;
  if not public.can(auth.uid(), case when p.kind='registration' then 'registration_fees' else 'fees' end, 'verify') then raise exception 'Not authorized'; end if;
  if p.status<>'awaiting' then raise exception 'Payment is not awaiting verification'; end if;
  update public.payments set status='verified', verified_at=now(), verified_by=auth.uid() where id=_payment;
  if p.kind='registration' then
    update public.students set registration_verified=true where id=p.student_id;
  else
    perform public.ensure_fee_periods(p.student_id);
    remaining := p.amount;
    for fp in select * from public.fee_periods where student_id=p.student_id and amount_paid < amount_due order by period_start for update loop
      exit when remaining <= 0;
      take := least(remaining, fp.amount_due - fp.amount_paid);
      update public.fee_periods set amount_paid = amount_paid + take where id=fp.id;
      insert into public.payment_allocations(payment_id, fee_period_id, amount) values (_payment, fp.id, take);
      remaining := remaining - take;
    end loop;
  end if;
  select user_id into uid from public.students where id=p.student_id;
  if uid is not null then
    insert into public.notifications(user_id, title, body, link) values (uid, 'Payment verified', 'Your payment of ' || p.amount || ' has been verified.', '/app/student/fees');
  end if;
end $$;

create or replace function public.reject_payment(_payment uuid, _note text) returns void
language plpgsql security definer set search_path=public as $$
declare p public.payments; uid uuid;
begin
  select * into p from public.payments where id=_payment for update;
  if p.id is null then raise exception 'Payment not found'; end if;
  if not public.can(auth.uid(), case when p.kind='registration' then 'registration_fees' else 'fees' end, 'verify') then raise exception 'Not authorized'; end if;
  if p.status<>'awaiting' then raise exception 'Payment is not awaiting verification'; end if;
  update public.payments set status='not_received', verified_at=now(), verified_by=auth.uid(), note=_note where id=_payment;
  select user_id into uid from public.students where id=p.student_id;
  if uid is not null then
    insert into public.notifications(user_id, title, body, link) values (uid, 'Payment not received', 'Your payment of ' || p.amount || ' was marked not received. Please submit a new proof.', '/app/student/fees');
  end if;
end $$;

-- CONTENT
create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 3 and 200),
  description text not null default '',
  content_html text not null default '',
  header_image_url text,
  status text not null default 'draft' check (status in ('draft','published')),
  author_id uuid,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.programmes (
  id uuid primary key default gen_random_uuid(),
  title text not null, description text not null default '', details_html text not null default '',
  image_url text, published boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null, rank text not null default '', description text not null default '',
  contact_type text, contact_info text, contact_label text, image_url text,
  published boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.gallery (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null, image_url text not null, caption text not null default '',
  published boolean not null default true, created_at timestamptz not null default now()
);
create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  contact_type text not null check (contact_type in ('email','phone','tiktok','facebook','instagram','telegram','x','whatsapp','address')),
  info text not null, label text, published boolean not null default true, sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create table public.site_pages (
  slug text primary key, title text not null, content_html text not null default '', updated_at timestamptz not null default now()
);
insert into public.site_pages(slug, title) values ('about','About Albani Katsina');
create table public.hero_slides (
  id uuid primary key default gen_random_uuid(),
  image_url text not null, storage_path text, caption text not null default '', sort_order int not null default 0,
  published boolean not null default true, created_at timestamptz not null default now()
);
create table public.suggestions (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(full_name) between 2 and 100),
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and length(email) <= 255),
  body text not null check (length(body) between 5 and 3000),
  status text not null default 'new' check (status in ('new','reviewed','resolved','archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, title text not null, body text not null default '', link text,
  channel text not null default 'in_app', delivery_status text not null default 'delivered',
  read_at timestamptz, created_at timestamptz not null default now()
);
create index on public.notifications(user_id, created_at desc);

grant select on public.news, public.programmes, public.staff, public.gallery, public.contacts, public.site_pages, public.hero_slides to anon, authenticated;
grant insert, update, delete on public.news, public.programmes, public.staff, public.gallery, public.contacts, public.hero_slides to authenticated;
grant update on public.site_pages to authenticated;
grant insert on public.suggestions to anon, authenticated;
grant select, update, delete on public.suggestions to authenticated;
grant select, update on public.notifications to authenticated;
grant all on public.news, public.programmes, public.staff, public.gallery, public.contacts, public.site_pages, public.hero_slides, public.suggestions, public.notifications to service_role;
alter table public.news enable row level security;
alter table public.programmes enable row level security;
alter table public.staff enable row level security;
alter table public.gallery enable row level security;
alter table public.contacts enable row level security;
alter table public.site_pages enable row level security;
alter table public.hero_slides enable row level security;
alter table public.suggestions enable row level security;
alter table public.notifications enable row level security;

create policy "news public" on public.news for select to anon, authenticated using (status='published' or public.can(auth.uid(),'news','view'));
create policy "news add" on public.news for insert to authenticated with check (public.can(auth.uid(),'news','add') and (status='draft' or public.can(auth.uid(),'news','publish')));
create policy "news edit" on public.news for update to authenticated using (public.can(auth.uid(),'news','edit') or public.can(auth.uid(),'news','publish'));
create policy "news del" on public.news for delete to authenticated using (public.can(auth.uid(),'news','delete'));
create policy "prog public" on public.programmes for select to anon, authenticated using (published or public.can(auth.uid(),'programmes','view'));
create policy "prog add" on public.programmes for insert to authenticated with check (public.can(auth.uid(),'programmes','add'));
create policy "prog edit" on public.programmes for update to authenticated using (public.can(auth.uid(),'programmes','edit') or public.can(auth.uid(),'programmes','publish'));
create policy "prog del" on public.programmes for delete to authenticated using (public.can(auth.uid(),'programmes','delete'));
create policy "staff public" on public.staff for select to anon, authenticated using (published or public.can(auth.uid(),'staff','view'));
create policy "staff add" on public.staff for insert to authenticated with check (public.can(auth.uid(),'staff','add'));
create policy "staff edit" on public.staff for update to authenticated using (public.can(auth.uid(),'staff','edit') or public.can(auth.uid(),'staff','publish'));
create policy "staff del" on public.staff for delete to authenticated using (public.can(auth.uid(),'staff','delete'));
create policy "gal public" on public.gallery for select to anon, authenticated using (published or public.can(auth.uid(),'gallery','view'));
create policy "gal add" on public.gallery for insert to authenticated with check (public.can(auth.uid(),'gallery','add'));
create policy "gal edit" on public.gallery for update to authenticated using (public.can(auth.uid(),'gallery','edit') or public.can(auth.uid(),'gallery','publish'));
create policy "gal del" on public.gallery for delete to authenticated using (public.can(auth.uid(),'gallery','delete'));
create policy "hero public" on public.hero_slides for select to anon, authenticated using (published or public.can(auth.uid(),'gallery','view'));
create policy "hero add" on public.hero_slides for insert to authenticated with check (public.can(auth.uid(),'gallery','add'));
create policy "hero edit" on public.hero_slides for update to authenticated using (public.can(auth.uid(),'gallery','edit'));
create policy "hero del" on public.hero_slides for delete to authenticated using (public.can(auth.uid(),'gallery','delete'));
create policy "contacts public" on public.contacts for select to anon, authenticated using (published or public.can(auth.uid(),'contacts','view'));
create policy "contacts add" on public.contacts for insert to authenticated with check (public.can(auth.uid(),'contacts','add'));
create policy "contacts edit" on public.contacts for update to authenticated using (public.can(auth.uid(),'contacts','edit'));
create policy "contacts del" on public.contacts for delete to authenticated using (public.can(auth.uid(),'contacts','delete'));
create policy "pages public" on public.site_pages for select to anon, authenticated using (true);
create policy "pages edit" on public.site_pages for update to authenticated using (public.has_role(auth.uid(),'admin'));
create policy "sugg submit" on public.suggestions for insert to anon, authenticated with check (status='new');
create policy "sugg read" on public.suggestions for select to authenticated using (public.can(auth.uid(),'suggestions','view'));
create policy "sugg edit" on public.suggestions for update to authenticated using (public.can(auth.uid(),'suggestions','edit'));
create policy "sugg del" on public.suggestions for delete to authenticated using (public.can(auth.uid(),'suggestions','delete') and status='archived');
create policy "notif own" on public.notifications for select to authenticated using (user_id=auth.uid());
create policy "notif own update" on public.notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create or replace function public.suggestion_rate_limit() returns trigger language plpgsql security definer set search_path=public as $$
begin
  if (select count(*) from public.suggestions where lower(email)=lower(new.email) and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Too many suggestions from this email. Please try again later.';
  end if;
  if (select count(*) from public.suggestions where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many submissions right now. Please try again shortly.';
  end if;
  new.status := 'new';
  return new;
end $$;
create trigger trg_sugg_rate before insert on public.suggestions for each row execute function public.suggestion_rate_limit();

create or replace function public.touch_updated() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
create trigger t_news before update on public.news for each row execute function public.touch_updated();
create trigger t_prog before update on public.programmes for each row execute function public.touch_updated();
create trigger t_staff before update on public.staff for each row execute function public.touch_updated();
create trigger t_sugg before update on public.suggestions for each row execute function public.touch_updated();

create or replace function public.news_publish_stamp() returns trigger language plpgsql as $$
begin
  if new.status='published' and (tg_op='INSERT' or old.status<>'published') then new.published_at := now(); end if;
  if tg_op='INSERT' then new.author_id := auth.uid(); end if;
  return new;
end $$;
create trigger t_news_pub before insert or update on public.news for each row execute function public.news_publish_stamp();

create trigger audit_news after insert or update or delete on public.news for each row execute function public.audit_trigger();
create trigger audit_programmes after insert or update or delete on public.programmes for each row execute function public.audit_trigger();
create trigger audit_staff after insert or update or delete on public.staff for each row execute function public.audit_trigger();
create trigger audit_gallery after insert or update or delete on public.gallery for each row execute function public.audit_trigger();
create trigger audit_contacts after insert or update or delete on public.contacts for each row execute function public.audit_trigger();
create trigger audit_suggestions after update or delete on public.suggestions for each row execute function public.audit_trigger();
create trigger audit_pages after update on public.site_pages for each row execute function public.audit_trigger();
create trigger audit_perms after update on public.headmaster_permissions for each row execute function public.audit_trigger();

-- DASHBOARD STATS
create or replace function public.dashboard_stats() returns jsonb language plpgsql stable security definer set search_path=public as $$
begin
  if not public.can(auth.uid(),'dashboard','view') then raise exception 'Not authorized'; end if;
  return jsonb_build_object(
    'ts', (select count(*) from public.students where status='active'),
    'tt', (select count(*) from public.teachers where active),
    'tti', (select count(distinct td.teacher_id) from public.teacher_departments td join public.teachers t on t.id=td.teacher_id where t.active and td.department='islamiyya'),
    'ttt', (select count(distinct td.teacher_id) from public.teacher_departments td join public.teachers t on t.id=td.teacher_id where t.active and td.department='tahfiz'),
    'tte', (select count(distinct td.teacher_id) from public.teacher_departments td join public.teachers t on t.id=td.teacher_id where t.active and td.department='extra'),
    'tsi', (select count(*) from public.students where status='active' and department='islamiyya'),
    'tst', (select count(*) from public.students where status='active' and department='tahfiz'),
    'tse', (select count(*) from public.students where status='active' and department='extra'),
    'graduated', (select count(*) from public.students where status='graduated'),
    'per_year', coalesce((select jsonb_agg(x order by x->>'sort') from (
        select jsonb_build_object('name', y.name, 'sort', lpad(y.sort_order::text,4,'0'),
          'islamiyya', count(s.*) filter (where s.department='islamiyya'),
          'tahfiz', count(s.*) filter (where s.department='tahfiz'),
          'extra', count(s.*) filter (where s.department='extra')) x
        from public.academic_years y left join public.students s on s.academic_year_id=y.id and s.status='active'
        group by y.id) q), '[]'::jsonb),
    'growth', coalesce((select jsonb_agg(jsonb_build_object('month', m, 'count', c) order by m) from (
        select to_char(date_trunc('month', enrolled_at),'YYYY-MM') m, count(*) c from public.students group by 1) g), '[]'::jsonb)
  );
end $$;
