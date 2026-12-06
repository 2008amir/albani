CREATE OR REPLACE FUNCTION public.delete_academic_year_contents(_year uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE student_record record;r jsonb;removed jsonb:='[]'::jsonb;files text[];exams_removed int;
BEGIN
 PERFORM 1 FROM public.academic_years WHERE id=_year FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Year not found'; END IF;
 SELECT coalesce(array_agg(p.proof_path),'{}') INTO files FROM public.payments p JOIN public.students s ON s.id=p.student_id WHERE s.academic_year_id=_year;
 DELETE FROM public.result_amendments WHERE result_item_id IN(SELECT i.id FROM public.result_items i JOIN public.exams e ON e.id=i.exam_id WHERE _year=ANY(e.class_year_ids) OR e.academic_year_id=_year OR i.class_year_id=_year);
 DELETE FROM public.exams WHERE _year=ANY(class_year_ids) OR academic_year_id=_year;
 GET DIAGNOSTICS exams_removed=ROW_COUNT;
 FOR student_record IN SELECT id FROM public.students WHERE academic_year_id=_year LOOP
  r:=public.delete_student_record(student_record.id);removed:=removed||jsonb_build_array(r);
 END LOOP;
 DELETE FROM public.result_items WHERE class_year_id=_year;
 DELETE FROM public.results WHERE class_year_id=_year;
 DELETE FROM public.result_amendments WHERE result_item_id IN(SELECT i.id FROM public.result_items i JOIN public.subjects sub ON sub.id=i.subject_id WHERE sub.academic_year_id=_year);
 DELETE FROM public.result_items WHERE subject_id IN(SELECT id FROM public.subjects WHERE academic_year_id=_year);
 DELETE FROM public.student_enrollments WHERE academic_year_id=_year;
 DELETE FROM public.teacher_assignments WHERE academic_year_id=_year OR subject_id IN(SELECT id FROM public.subjects WHERE academic_year_id=_year);
 DELETE FROM public.subjects WHERE academic_year_id=_year;
 DELETE FROM public.reg_no_pool WHERE year_code=(SELECT code_new FROM public.academic_years WHERE id=_year);
 DELETE FROM public.reg_sequences_new WHERE year_code=(SELECT code_new FROM public.academic_years WHERE id=_year);
 DELETE FROM public.reg_sequences WHERE year_code=(SELECT code FROM public.academic_years WHERE id=_year);
 DELETE FROM public.academic_years WHERE id=_year;
 RETURN jsonb_build_object('students',removed,'proof_paths',files,'exams_deleted',exams_removed);
END $$;