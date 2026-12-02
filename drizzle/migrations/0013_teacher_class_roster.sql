create or replace function public.teacher_class_students(_department public.department, _year uuid)
returns table(id uuid, reg_no text, first_name text, second_name text, other_name text, status public.account_status)
language plpgsql stable security definer set search_path=public as $$
begin
 if not exists (select 1 from public.teacher_assignments ta join public.subjects sub on sub.id=ta.subject_id join public.teachers t on t.id=ta.teacher_id join public.teacher_departments td on td.teacher_id=t.id and td.department=_department where t.user_id=auth.uid() and t.active and ta.academic_year_id=_year and sub.department=_department) then
  raise exception 'You are not assigned to this class' using errcode='42501';
 end if;
 return query select s.id,s.reg_no,s.first_name,s.second_name,s.other_name,s.status from public.students s where s.department=_department and s.academic_year_id=_year order by s.reg_no;
end $$;
revoke all on function public.teacher_class_students(public.department,uuid) from public,anon;
grant execute on function public.teacher_class_students(public.department,uuid) to authenticated;