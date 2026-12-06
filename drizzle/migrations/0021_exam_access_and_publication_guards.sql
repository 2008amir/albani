CREATE OR REPLACE FUNCTION public.teacher_can_read_exam_item(_exam uuid,_student uuid,_subject uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT EXISTS(SELECT 1 FROM public.students s JOIN public.exams e ON e.id=_exam AND e.department=s.department AND s.academic_year_id=ANY(e.class_year_ids) JOIN public.teacher_assignments a ON a.academic_year_id=s.academic_year_id AND a.subject_id=_subject AND a.teacher_id=public.my_teacher_id() WHERE s.id=_student);
$$;
REVOKE ALL ON FUNCTION public.teacher_can_read_exam_item(uuid,uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.teacher_can_read_exam_item(uuid,uuid,uuid) TO authenticated;
ALTER POLICY "items read" ON public.result_items TO authenticated USING(public.can(auth.uid(),'results','view') OR teacher_id=public.my_teacher_id() OR public.teacher_can_read_exam_item(exam_id,student_id,subject_id) OR (student_id=public.my_student_id() AND EXISTS(SELECT 1 FROM public.exams e WHERE e.id=result_items.exam_id AND e.status='published')));

CREATE OR REPLACE FUNCTION public.guard_exam_publication() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c record;
BEGIN
 IF OLD.status='open' AND NEW.status='published' THEN
  IF NOT public.can(auth.uid(),'results','publish') OR NOT public.can_access_department(auth.uid(),OLD.department) THEN RAISE EXCEPTION 'Not authorized to publish'; END IF;
  SELECT * INTO c FROM public.exam_completeness(OLD.id);
  IF c.required=0 OR c.missing>0 OR EXISTS(SELECT 1 FROM public.exam_teacher_progress(OLD.id) p WHERE p.teacher_id IS NULL OR p.submitted<p.required) THEN RAISE EXCEPTION 'Every teacher must submit complete scores for every student before publication'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.results WHERE exam_id=OLD.id) THEN RAISE EXCEPTION 'Use Publish result to calculate and publish this exam'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER guard_exam_publication BEFORE UPDATE ON public.exams FOR EACH ROW EXECUTE FUNCTION public.guard_exam_publication();

CREATE OR REPLACE FUNCTION public.delete_academic_year_contents(_year uuid) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE s record;r jsonb;removed jsonb:='[]'::jsonb;files text[];exams_removed int;
BEGIN
 PERFORM 1 FROM public.academic_years WHERE id=_year FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Year not found'; END IF;
 SELECT coalesce(array_agg(p.proof_path),'{}') INTO files FROM public.payments p JOIN public.students s ON s.id=p.student_id WHERE s.academic_year_id=_year;
 DELETE FROM public.result_amendments WHERE result_item_id IN(SELECT i.id FROM public.result_items i JOIN public.exams e ON e.id=i.exam_id WHERE _year=ANY(e.class_year_ids) OR e.academic_year_id=_year OR i.class_year_id=_year);
 DELETE FROM public.exams WHERE _year=ANY(class_year_ids) OR academic_year_id=_year;
 GET DIAGNOSTICS exams_removed=ROW_COUNT;
 FOR s IN SELECT id FROM public.students WHERE academic_year_id=_year LOOP
  r:=public.delete_student_record(s.id);removed:=removed||jsonb_build_array(r);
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