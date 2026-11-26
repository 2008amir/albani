
create or replace function public.release_reg_no(_dept public.department, _year uuid, _reg text) returns void
language plpgsql security definer set search_path=public as $$
declare yc char(2); n int;
begin
  select code into yc from public.academic_years where id=_year;
  n := right(_reg, 4)::int;
  update public.reg_sequences set last_value = last_value - 1
   where department=_dept and year_code=yc and last_value = n
     and not exists(select 1 from public.students where reg_no=_reg);
end $$;
revoke execute on function public.release_reg_no(public.department, uuid, text) from public, anon, authenticated;
grant execute on function public.release_reg_no(public.department, uuid, text) to service_role;
delete from public.reg_sequences where not exists (select 1 from public.students);
