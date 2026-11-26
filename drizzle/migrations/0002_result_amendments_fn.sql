
create or replace function public.amend_result_item(_item uuid, _ca numeric, _exam numeric, _reason text) returns void
language plpgsql security definer set search_path=public as $$
declare it public.result_items; ex uuid;
begin
  if not public.can(auth.uid(),'results','edit') then raise exception 'Not authorized'; end if;
  if coalesce(length(trim(_reason)),0) < 5 then raise exception 'A reason is required'; end if;
  select * into it from public.result_items where id=_item for update;
  if it.id is null then raise exception 'Result entry not found'; end if;
  ex := it.exam_id;
  perform set_config('app.amend','on',true);
  update public.result_items set ca=_ca, exam=_exam where id=_item;
  insert into public.result_amendments(result_item_id, old_ca, old_exam, new_ca, new_exam, reason, amended_by)
  values (_item, it.ca, it.exam, _ca, _exam, trim(_reason), auth.uid());
  if exists(select 1 from public.exams where id=ex and status='published') then
    update public.result_items ri set subject_position=x.pos from (select id, rank() over (partition by subject_id order by total desc) pos from public.result_items where exam_id=ex) x where ri.id=x.id;
    update public.results r set total=x.t, average=x.a from (select student_id, sum(total) t, round(avg(total),2) a from public.result_items where exam_id=ex group by student_id) x where r.exam_id=ex and r.student_id=x.student_id;
    update public.results r set position=x.p from (select id, rank() over (order by total desc) p from public.results where exam_id=ex) x where r.id=x.id;
  end if;
  perform set_config('app.amend','off',true);
end $$;
