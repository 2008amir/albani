CREATE OR REPLACE FUNCTION public.save_teacher_exam_sheet(_exam uuid,_year uuid,_subject uuid,_marks jsonb,_submit boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.exams;tid uuid;needed int;supplied int;n int;
BEGIN
 tid:=public.my_teacher_id();
 IF tid IS NULL OR NOT EXISTS(SELECT 1 FROM public.teachers WHERE id=tid AND active) THEN RAISE EXCEPTION 'Active teacher account required'; END IF;
 SELECT * INTO e FROM public.exams WHERE id=_exam FOR UPDATE;
 IF e.id IS NULL OR e.status<>'open' OR NOT(_year=ANY(e.class_year_ids)) OR NOT public.teacher_has_dept(e.department) OR NOT EXISTS(SELECT 1 FROM public.teacher_assignments a JOIN public.subjects s ON s.id=a.subject_id WHERE a.teacher_id=tid AND a.subject_id=_subject AND a.academic_year_id=_year AND s.department=e.department AND (s.academic_year_id IS NULL OR s.academic_year_id=_year)) THEN RAISE EXCEPTION 'This exam sheet is not assigned to you or is closed'; END IF;
 IF jsonb_typeof(_marks) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'Invalid marks'; END IF;
 SELECT count(*) INTO needed FROM public.students WHERE department=e.department AND academic_year_id=_year AND status='active';
 SELECT count(DISTINCT m.student_id) INTO supplied FROM jsonb_to_recordset(_marks) AS m(student_id uuid,ca numeric,exam numeric) JOIN public.students s ON s.id=m.student_id WHERE s.department=e.department AND s.academic_year_id=_year AND s.status='active' AND (m.ca IS NULL OR m.ca BETWEEN 0 AND e.ca_max) AND (m.exam IS NULL OR m.exam BETWEEN 0 AND e.exam_max) AND (NOT _submit OR (m.ca IS NOT NULL AND m.exam IS NOT NULL));
 IF supplied<>jsonb_array_length(_marks) OR (_submit AND (needed=0 OR supplied<>needed)) THEN RAISE EXCEPTION 'Fill valid CA and Exam marks for every student in this class before submitting'; END IF;
 IF EXISTS(SELECT 1 FROM public.result_items r JOIN public.students s ON s.id=r.student_id WHERE r.exam_id=_exam AND r.subject_id=_subject AND s.academic_year_id=_year AND r.status IN('submitted','approved')) THEN RAISE EXCEPTION 'This sheet has already been submitted; wait for it to be returned before editing'; END IF;
 PERFORM set_config('app.teacher_save','on',true);
 INSERT INTO public.result_items(exam_id,student_id,subject_id,teacher_id,ca,exam,status) SELECT _exam,m.student_id,_subject,tid,m.ca,m.exam,CASE WHEN _submit THEN 'submitted' ELSE 'draft' END FROM jsonb_to_recordset(_marks) AS m(student_id uuid,ca numeric,exam numeric) ON CONFLICT(exam_id,student_id,subject_id) DO UPDATE SET ca=excluded.ca,exam=excluded.exam,status=excluded.status,teacher_id=excluded.teacher_id;
 GET DIAGNOSTICS n=ROW_COUNT;
 PERFORM set_config('app.teacher_save','off',true);
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.save_teacher_exam_sheet(uuid,uuid,uuid,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_teacher_exam_sheet(uuid,uuid,uuid,jsonb,boolean) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.save_teacher_exam_marks(uuid,jsonb,boolean) FROM authenticated;
COMMENT ON FUNCTION public.save_teacher_exam_marks(uuid,jsonb,boolean) IS 'DEPRECATED: replaced by class-and-subject save_teacher_exam_sheet';

CREATE OR REPLACE FUNCTION public.delete_academic_year_contents(_year uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s record;r jsonb;removed jsonb:='[]'::jsonb;files text[];exams_removed int;
BEGIN
 PERFORM 1 FROM public.academic_years WHERE id=_year FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Year not found'; END IF;
 SELECT coalesce(array_agg(p.proof_path),'{}') INTO files FROM public.payments p JOIN public.students s ON s.id=p.student_id WHERE s.academic_year_id=_year;
 DELETE FROM public.result_amendments WHERE result_item_id IN(SELECT i.id FROM public.result_items i JOIN public.exams e ON e.id=i.exam_id WHERE _year=ANY(e.class_year_ids) OR e.academic_year_id=_year);
 DELETE FROM public.exams WHERE _year=ANY(class_year_ids) OR academic_year_id=_year;
 GET DIAGNOSTICS exams_removed=ROW_COUNT;
 FOR s IN SELECT id FROM public.students WHERE academic_year_id=_year LOOP
  r:=public.delete_student_record(s.id);removed:=removed||jsonb_build_array(r);
 END LOOP;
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
REVOKE ALL ON FUNCTION public.delete_academic_year_contents(uuid) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.delete_academic_year_contents(uuid) TO service_role;
REVOKE EXECUTE ON FUNCTION public.remove_academic_year(uuid) FROM authenticated;
COMMENT ON FUNCTION public.remove_academic_year(uuid) IS 'DEPRECATED: replaced by confirmed destructive year deletion through portal-actions';