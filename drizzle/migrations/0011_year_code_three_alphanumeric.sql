-- Year codes are now alphanumeric, up to 3 characters (was: exactly two digits).

-- 1. academic_years: new code column accepting 1-3 letters or numbers
alter table public.academic_years add column code_new varchar(3);
update public.academic_years set code_new = code where code_new is null;
alter table public.academic_years add constraint academic_years_code_new_format check (code_new ~ '^[A-Za-z0-9]{1,3}$');
alter table public.academic_years alter column code_new set not null;
-- the old two-digit column is no longer written by the app
alter table public.academic_years alter column code set default '00';
comment on column public.academic_years.code is 'DEPRECATED: replaced by code_new (alphanumeric, up to 3 characters)';

-- 2. reg_sequences: counters keyed by the wider code
create table public.reg_sequences_new (
  department public.department not null,
  year_code varchar(3) not null,
  last_value int not null default 0,
  primary key(department, year_code)
);
grant all on public.reg_sequences_new to service_role;
alter table public.reg_sequences_new enable row level security;
insert into public.reg_sequences_new(department, year_code, last_value)
  select department, year_code, last_value from public.reg_sequences;
comment on table public.reg_sequences is 'DEPRECATED: replaced by reg_sequences_new (year_code up to 3 alphanumeric characters)';

-- 3. registration number generation uses the new code and the new counters
create or replace function public.next_reg_no(_dept public.department, _year uuid) returns text
language plpgsql security definer set search_path=public as $$
declare yc varchar(3); n int; prefix text;
begin
  select code_new into yc from public.academic_years where id=_year;
  if yc is null then raise exception 'Academic year not found'; end if;
  insert into public.reg_sequences_new(department, year_code, last_value) values (_dept, yc, 1)
  on conflict (department, year_code) do update set last_value = reg_sequences_new.last_value + 1
  returning last_value into n;
  prefix := case _dept when 'extra' then 'MAKE' when 'islamiyya' then 'MAKI' else 'MAKT' end;
  return prefix || yc || lpad(n::text, 4, '0');
end $$;
revoke execute on function public.next_reg_no(public.department, uuid) from public, anon, authenticated;
grant execute on function public.next_reg_no(public.department, uuid) to service_role;

create or replace function public.release_reg_no(_dept public.department, _year uuid, _reg text) returns void
language plpgsql security definer set search_path=public as $$
declare yc varchar(3); n int;
begin
  select code_new into yc from public.academic_years where id=_year;
  n := right(_reg, 4)::int;
  update public.reg_sequences_new set last_value = last_value - 1
   where department=_dept and year_code=yc and last_value = n
     and not exists(select 1 from public.students where reg_no=_reg);
end $$;
revoke execute on function public.release_reg_no(public.department, uuid, text) from public, anon, authenticated;
grant execute on function public.release_reg_no(public.department, uuid, text) to service_role;

-- 4. the public QR lookup accepts the wider registration number shape
create or replace function public.student_qr_details(_reg_no text)
 returns jsonb language sql stable security definer set search_path to 'public' as $function$
 select jsonb_build_object(
 'reg_no',s.reg_no,'status',s.status,'first_name',coalesce(f.first_name,s.first_name),
 'middle_name',coalesce(f.second_name,s.second_name),'other_name',coalesce(f.other_name,s.other_name),
 'phone',coalesce(f.phone,s.phone),'address',concat_ws(', ',f.address_line1,f.address_line2,f.address_line3),
 'email',f.email,'guardian_name',f.guardian_name,'guardian_phone',f.guardian_phone,'guardian_address',f.guardian_address,
 'department',s.department,'class_name',y.name,'enrolled_at',s.enrolled_at,'photo_path',s.photo_path)
 from public.students s left join public.student_forms f on f.student_id=s.id
 left join public.academic_years y on y.id=s.academic_year_id
 where s.reg_no=upper(trim(_reg_no)) and upper(trim(_reg_no)) ~ '^MAK[EIT][A-Z0-9]{5,7}$' limit 1;
$function$;