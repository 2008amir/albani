create table public.reg_no_pool (
  department public.department not null,
  year_code varchar(3) not null,
  seq int not null,
  primary key (department, year_code, seq)
);
grant all on public.reg_no_pool to service_role;
alter table public.reg_no_pool enable row level security;

create or replace function public.next_reg_no(_dept public.department, _year uuid) returns text
language plpgsql security definer set search_path=public as $$
declare yc varchar(3); n int; prefix text;
begin
  select code_new into yc from public.academic_years where id=_year;
  if yc is null then raise exception 'Academic year not found'; end if;
  prefix := case _dept when 'extra' then 'MAKE' when 'islamiyya' then 'MAKI' else 'MAKT' end;
  delete from public.reg_no_pool p
   where (p.department, p.year_code, p.seq) = (
     select department, year_code, seq from public.reg_no_pool
      where department=_dept and year_code=yc
        and not exists(select 1 from public.students s where s.reg_no = prefix || yc || lpad(reg_no_pool.seq::text,4,'0'))
      order by seq limit 1 for update skip locked)
  returning p.seq into n;
  if n is null then
    insert into public.reg_sequences_new(department, year_code, last_value) values (_dept, yc, 1)
    on conflict (department, year_code) do update set last_value = reg_sequences_new.last_value + 1
    returning last_value into n;
  end if;
  return prefix || yc || lpad(n::text, 4, '0');
end $$;
revoke execute on function public.next_reg_no(public.department, uuid) from public, anon, authenticated;
grant execute on function public.next_reg_no(public.department, uuid) to service_role;

create or replace function public.release_reg_no(_dept public.department, _year uuid, _reg text) returns void
language plpgsql security definer set search_path=public as $$
declare yc varchar(3); n int;
begin
  if exists(select 1 from public.students where reg_no=_reg) then return; end if;
  yc := substring(_reg from 5 for length(_reg) - 8);
  n := right(_reg, 4)::int;
  insert into public.reg_no_pool(department, year_code, seq) values (_dept, yc, n) on conflict do nothing;
end $$;
revoke execute on function public.release_reg_no(public.department, uuid, text) from public, anon, authenticated;
grant execute on function public.release_reg_no(public.department, uuid, text) to service_role;

create or replace function public.delete_student_record(_student uuid) returns jsonb
language plpgsql security definer set search_path=public as $$
declare s public.students;
begin
  select * into s from public.students where id=_student for update;
  if s.id is null then raise exception 'Student not found'; end if;
  delete from public.payment_allocations where payment_id in (select id from public.payments where student_id=_student)
     or fee_period_id in (select id from public.fee_periods where student_id=_student);
  delete from public.payments where student_id=_student;
  delete from public.fee_periods where student_id=_student;
  delete from public.reminders where student_id=_student;
  delete from public.result_amendments where result_item_id in (select id from public.result_items where student_id=_student);
  delete from public.result_items where student_id=_student;
  delete from public.results where student_id=_student;
  delete from public.student_enrollments where student_id=_student;
  delete from public.student_forms where student_id=_student;
  delete from public.students where id=_student;
  perform public.release_reg_no(s.department, s.academic_year_id, s.reg_no);
  return jsonb_build_object('user_id', s.user_id, 'reg_no', s.reg_no, 'photo_path', s.photo_path);
end $$;
revoke execute on function public.delete_student_record(uuid) from public, anon, authenticated;
grant execute on function public.delete_student_record(uuid) to service_role;