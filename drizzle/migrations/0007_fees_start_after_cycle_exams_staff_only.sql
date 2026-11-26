CREATE OR REPLACE FUNCTION public.ensure_fee_periods(_student uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare s public.students; cfg public.fee_configs; d date; last_end date;
begin
  select * into s from public.students where id=_student;
  if s.id is null or s.status<>'active' then return; end if;
  select * into cfg from public.fee_configs where department=s.department and kind='school';
  if cfg.amount is null or cfg.amount <= 0 then return; end if;
  select max(period_end) into last_end from public.fee_periods where student_id=_student;
  -- first billing period begins one full cycle after enrolment
  d := coalesce(last_end, s.enrolled_at::date + cfg.duration_days);
  while d <= current_date loop
    insert into public.fee_periods(student_id, period_start, period_end, amount_due)
    values (_student, d, d + cfg.duration_days, cfg.amount) on conflict do nothing;
    d := d + cfg.duration_days;
  end loop;
end $$;

DROP POLICY IF EXISTS "exams create" ON public.exams;
CREATE POLICY "exams create" ON public.exams FOR INSERT TO authenticated
  WITH CHECK (status = 'open' AND public.can(auth.uid(), 'results', 'add'));