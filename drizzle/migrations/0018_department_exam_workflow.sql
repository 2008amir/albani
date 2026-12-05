ALTER TABLE public.academic_years ADD COLUMN IF NOT EXISTS archived boolean NOT NULL DEFAULT false;
ALTER TABLE public.exams ADD COLUMN IF NOT EXISTS class_year_ids uuid[] NOT NULL DEFAULT '{}';
UPDATE public.exams SET class_year_ids=ARRAY[academic_year_id] WHERE cardinality(class_year_ids)=0;
COMMENT ON COLUMN public.exams.academic_year_id IS 'DEPRECATED: compatibility anchor only; class_year_ids defines examination classes';

CREATE OR REPLACE FUNCTION public.remove_academic_year(_year uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.can(auth.uid(),'academic_years','edit') THEN RAISE EXCEPTION 'Not authorized'; END IF;
 UPDATE public.academic_years SET archived=true,is_current=false WHERE id=_year;
 IF NOT FOUND THEN RAISE EXCEPTION 'Year not found'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.remove_academic_year(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.remove_academic_year(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_exam_creation() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF TG_OP='UPDATE' THEN
  IF NEW.department IS DISTINCT FROM OLD.department OR NEW.class_year_ids IS DISTINCT FROM OLD.class_year_ids OR NEW.academic_year_id IS DISTINCT FROM OLD.academic_year_id THEN RAISE EXCEPTION 'Exam department and classes cannot be changed'; END IF;
  RETURN NEW;
 END IF;
 PERFORM pg_advisory_xact_lock(hashtext('department-exam:'||NEW.department::text));
 IF EXISTS(SELECT 1 FROM public.exams WHERE department=NEW.department AND status='open') THEN RAISE EXCEPTION 'Publish or delete the existing unpublished exam in this department first'; END IF;
 SELECT array_agg(DISTINCT academic_year_id ORDER BY academic_year_id) INTO NEW.class_year_ids FROM public.students WHERE department=NEW.department AND status='active';
 IF coalesce(cardinality(NEW.class_year_ids),0)=0 THEN RAISE EXCEPTION 'This department has no active students'; END IF;
 NEW.academic_year_id:=NEW.class_year_ids[1];
 NEW.created_by:=auth.uid();
 RETURN NEW;
END $$;
CREATE TRIGGER guard_exam_creation BEFORE INSERT OR UPDATE ON public.exams FOR EACH ROW EXECUTE FUNCTION public.guard_exam_creation();

CREATE OR REPLACE FUNCTION public.create_department_exam(_name text,_department public.department,_ca_max numeric,_exam_max numeric,_exam_date date) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v uuid; y uuid;
BEGIN
 IF NOT public.can(auth.uid(),'results','add') OR NOT public.can_access_department(auth.uid(),_department) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF trim(_name)='' OR _ca_max<0 OR _exam_max<0 OR _ca_max+_exam_max<>100 OR _exam_date IS NULL THEN RAISE EXCEPTION 'Enter a name, date and score maximums adding up to 100'; END IF;
 SELECT academic_year_id INTO y FROM public.students WHERE department=_department AND status='active' LIMIT 1;
 IF y IS NULL THEN RAISE EXCEPTION 'This department has no active students'; END IF;
 INSERT INTO public.exams(name,department,academic_year_id,ca_max,exam_max,exam_date,status,created_by) VALUES(trim(_name),_department,y,_ca_max,_exam_max,_exam_date,'open',auth.uid()) RETURNING id INTO v;
 RETURN v;
END $$;
REVOKE ALL ON FUNCTION public.create_department_exam(text,public.department,numeric,numeric,date) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.create_department_exam(text,public.department,numeric,numeric,date) TO authenticated;

CREATE OR REPLACE FUNCTION public.delete_unpublished_exam(_exam uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.exams;
BEGIN
 SELECT * INTO e FROM public.exams WHERE id=_exam FOR UPDATE;
 IF e.id IS NULL THEN RAISE EXCEPTION 'Exam not found'; END IF;
 IF NOT public.can(auth.uid(),'results','delete') OR NOT public.can_access_department(auth.uid(),e.department) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF e.status<>'open' THEN RAISE EXCEPTION 'Published exams cannot be deleted'; END IF;
 DELETE FROM public.result_amendments WHERE result_item_id IN(SELECT id FROM public.result_items WHERE exam_id=_exam);
 DELETE FROM public.exams WHERE id=_exam;
END $$;
REVOKE ALL ON FUNCTION public.delete_unpublished_exam(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.delete_unpublished_exam(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.result_item_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE ex public.exams; st public.students; sub public.subjects; tid uuid;
BEGIN
 SELECT * INTO ex FROM public.exams WHERE id=NEW.exam_id;
 SELECT * INTO st FROM public.students WHERE id=NEW.student_id;
 SELECT * INTO sub FROM public.subjects WHERE id=NEW.subject_id;
 IF ex.id IS NULL OR st.id IS NULL OR sub.id IS NULL THEN RAISE EXCEPTION 'Exam, student or subject not found'; END IF;
 IF ex.status='published' AND current_setting('app.amend',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'Published results cannot be edited'; END IF;
 IF st.department<>ex.department OR NOT(st.academic_year_id=ANY(ex.class_year_ids)) OR sub.department<>ex.department OR (sub.academic_year_id IS NOT NULL AND sub.academic_year_id<>st.academic_year_id) THEN RAISE EXCEPTION 'Student or subject does not belong to this exam'; END IF;
 IF NEW.ca<0 OR NEW.ca>ex.ca_max OR NEW.exam<0 OR NEW.exam>ex.exam_max THEN RAISE EXCEPTION 'Marks exceed the allowed score range'; END IF;
 IF NOT public.is_staff(auth.uid()) THEN
  tid:=public.my_teacher_id();
  IF current_setting('app.teacher_save',true) IS DISTINCT FROM 'on' THEN RAISE EXCEPTION 'Fill scores for every assigned student before saving'; END IF;
  IF tid IS NULL OR NOT EXISTS(SELECT 1 FROM public.teacher_assignments WHERE teacher_id=tid AND subject_id=NEW.subject_id AND academic_year_id=st.academic_year_id) OR NOT public.teacher_has_dept(ex.department) THEN RAISE EXCEPTION 'You are not assigned to this subject'; END IF;
  NEW.teacher_id:=tid;
  IF TG_OP='UPDATE' AND OLD.status='approved' THEN RAISE EXCEPTION 'Approved entries cannot be changed'; END IF;
  IF NEW.status NOT IN('draft','submitted') THEN NEW.status:='draft'; END IF;
 END IF;
 NEW.grade:=public.grade_for(coalesce(NEW.ca,0)+coalesce(NEW.exam,0));
 IF NEW.status IN('submitted','approved') AND (NEW.ca IS NULL OR NEW.exam IS NULL) THEN RAISE EXCEPTION 'CA and Exam are required for every student'; END IF;
 IF NEW.status='submitted' AND (TG_OP='INSERT' OR OLD.status<>'submitted') THEN NEW.submitted_at:=now(); END IF;
 NEW.updated_at:=now();
 RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.save_teacher_exam_marks(_exam uuid,_marks jsonb,_submit boolean) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.exams; tid uuid; needed int; supplied int; n int;
BEGIN
 tid:=public.my_teacher_id();
 IF tid IS NULL OR NOT EXISTS(SELECT 1 FROM public.teachers WHERE id=tid AND active) THEN RAISE EXCEPTION 'Active teacher account required'; END IF;
 SELECT * INTO e FROM public.exams WHERE id=_exam FOR UPDATE;
 IF e.id IS NULL OR e.status<>'open' OR NOT public.teacher_has_dept(e.department) THEN RAISE EXCEPTION 'Exam is not open for your department'; END IF;
 IF jsonb_typeof(_marks)<>'array' THEN RAISE EXCEPTION 'Invalid marks'; END IF;
 SELECT count(*) INTO needed FROM public.students s JOIN public.teacher_assignments a ON a.academic_year_id=s.academic_year_id AND a.teacher_id=tid JOIN public.subjects sub ON sub.id=a.subject_id AND sub.department=s.department AND (sub.academic_year_id IS NULL OR sub.academic_year_id=s.academic_year_id) WHERE s.department=e.department AND s.status='active' AND s.academic_year_id=ANY(e.class_year_ids);
 SELECT count(DISTINCT (m.student_id,m.subject_id)) INTO supplied FROM jsonb_to_recordset(_marks) AS m(student_id uuid,subject_id uuid,ca numeric,exam numeric) JOIN public.students s ON s.id=m.student_id JOIN public.teacher_assignments a ON a.teacher_id=tid AND a.subject_id=m.subject_id AND a.academic_year_id=s.academic_year_id JOIN public.subjects sub ON sub.id=m.subject_id AND sub.department=e.department AND (sub.academic_year_id IS NULL OR sub.academic_year_id=s.academic_year_id) WHERE s.department=e.department AND s.status='active' AND s.academic_year_id=ANY(e.class_year_ids) AND m.ca IS NOT NULL AND m.exam IS NOT NULL AND m.ca BETWEEN 0 AND e.ca_max AND m.exam BETWEEN 0 AND e.exam_max;
 IF needed=0 OR supplied<>needed OR jsonb_array_length(_marks)<>needed THEN RAISE EXCEPTION 'Fill valid CA and Exam scores for every assigned student before saving or submitting'; END IF;
 PERFORM set_config('app.teacher_save','on',true);
 INSERT INTO public.result_items(exam_id,student_id,subject_id,teacher_id,ca,exam,status) SELECT _exam,m.student_id,m.subject_id,tid,m.ca,m.exam,CASE WHEN _submit THEN 'submitted' ELSE 'draft' END FROM jsonb_to_recordset(_marks) AS m(student_id uuid,subject_id uuid,ca numeric,exam numeric) WHERE NOT EXISTS(SELECT 1 FROM public.result_items r WHERE r.exam_id=_exam AND r.student_id=m.student_id AND r.subject_id=m.subject_id AND r.status='approved') ON CONFLICT(exam_id,student_id,subject_id) DO UPDATE SET ca=excluded.ca,exam=excluded.exam,status=excluded.status,teacher_id=excluded.teacher_id;
 GET DIAGNOSTICS n=ROW_COUNT;
 PERFORM set_config('app.teacher_save','off',true);
 RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.save_teacher_exam_marks(uuid,jsonb,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.save_teacher_exam_marks(uuid,jsonb,boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.exam_completeness(_exam uuid) RETURNS TABLE(required integer,submitted integer,missing integer) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 WITH e AS(SELECT * FROM public.exams WHERE id=_exam AND public.can_access_department(auth.uid(),department)), req AS(SELECT s.id sid,sub.id subid,s.academic_year_id y FROM e JOIN public.students s ON s.department=e.department AND s.academic_year_id=ANY(e.class_year_ids) AND s.status='active' JOIN public.subjects sub ON sub.department=e.department AND (sub.academic_year_id IS NULL OR sub.academic_year_id=s.academic_year_id)), done AS(SELECT r.* FROM req r JOIN public.result_items i ON i.exam_id=_exam AND i.student_id=r.sid AND i.subject_id=r.subid AND i.status IN('submitted','approved') AND i.ca IS NOT NULL AND i.exam IS NOT NULL WHERE EXISTS(SELECT 1 FROM public.teacher_assignments a JOIN public.teachers t ON t.id=a.teacher_id AND t.active WHERE a.academic_year_id=r.y AND a.subject_id=r.subid AND a.teacher_id=i.teacher_id)) SELECT (SELECT count(*)::int FROM req),(SELECT count(*)::int FROM done),(SELECT count(*)::int FROM req)-(SELECT count(*)::int FROM done);
$$;

CREATE OR REPLACE FUNCTION public.exam_teacher_progress(_exam uuid) RETURNS TABLE(year_id uuid,class_name text,teacher_id uuid,teacher_name text,subject_name text,required bigint,submitted bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT y.id,y.name,t.id,coalesce(t.full_name,'No teacher assigned'),sub.name,count(s.id),count(i.id) FILTER(WHERE i.status IN('submitted','approved') AND i.ca IS NOT NULL AND i.exam IS NOT NULL) FROM public.exams e JOIN public.academic_years y ON y.id=ANY(e.class_year_ids) JOIN public.students s ON s.academic_year_id=y.id AND s.department=e.department AND s.status='active' LEFT JOIN public.subjects sub ON sub.department=e.department AND (sub.academic_year_id IS NULL OR sub.academic_year_id=y.id) LEFT JOIN public.teacher_assignments a ON a.subject_id=sub.id AND a.academic_year_id=y.id LEFT JOIN public.teachers t ON t.id=a.teacher_id AND t.active LEFT JOIN public.result_items i ON i.exam_id=e.id AND i.student_id=s.id AND i.subject_id=sub.id AND i.teacher_id=t.id WHERE e.id=_exam AND public.can(auth.uid(),'results','view') AND public.can_access_department(auth.uid(),e.department) GROUP BY y.id,y.name,t.id,t.full_name,sub.id,sub.name ORDER BY y.name,t.full_name,sub.name;
$$;
REVOKE ALL ON FUNCTION public.exam_teacher_progress(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.exam_teacher_progress(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.publish_exam(_exam uuid) RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE c record;n int;e public.exams;
BEGIN
 SELECT * INTO e FROM public.exams WHERE id=_exam FOR UPDATE;
 IF NOT public.can(auth.uid(),'results','publish') OR NOT public.can_access_department(auth.uid(),e.department) THEN RAISE EXCEPTION 'Not authorized to publish'; END IF;
 IF e.id IS NULL OR e.status<>'open' THEN RAISE EXCEPTION 'Exam not found or already published'; END IF;
 SELECT * INTO c FROM public.exam_completeness(_exam);
 IF c.required=0 THEN RAISE EXCEPTION 'No students or subjects configured'; END IF;
 IF c.missing>0 OR EXISTS(SELECT 1 FROM public.exam_teacher_progress(_exam) p WHERE p.teacher_id IS NULL OR p.submitted<p.required) THEN RAISE EXCEPTION 'Every teacher must submit complete scores for every student before publication'; END IF;
 UPDATE public.result_items SET status='approved' WHERE exam_id=_exam AND status IN('submitted','approved');
 UPDATE public.result_items ri SET subject_position=x.pos FROM(SELECT i.id,rank() OVER(PARTITION BY i.subject_id,s.academic_year_id ORDER BY i.total DESC) pos FROM public.result_items i JOIN public.students s ON s.id=i.student_id WHERE i.exam_id=_exam AND i.status='approved') x WHERE ri.id=x.id;
 INSERT INTO public.results(exam_id,student_id,total,average,position,subjects_count) SELECT _exam,i.student_id,sum(i.total),round(avg(i.total),2),rank() OVER(PARTITION BY s.academic_year_id ORDER BY sum(i.total) DESC),count(*) FROM public.result_items i JOIN public.students s ON s.id=i.student_id WHERE i.exam_id=_exam AND i.status='approved' AND s.status='active' GROUP BY i.student_id,s.academic_year_id;
 GET DIAGNOSTICS n=ROW_COUNT;
 UPDATE public.exams SET status='published',published_at=now(),published_by=auth.uid() WHERE id=_exam;
 INSERT INTO public.notifications(user_id,title,body,link) SELECT s.user_id,'Result published',e.name||' results are now available.','/app/student/results' FROM public.results r JOIN public.students s ON s.id=r.student_id WHERE r.exam_id=_exam AND s.user_id IS NOT NULL;
 RETURN n;
END $$;