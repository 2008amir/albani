ALTER TABLE public.results ADD COLUMN IF NOT EXISTS class_year_id uuid REFERENCES public.academic_years(id);
ALTER TABLE public.result_items ADD COLUMN IF NOT EXISTS class_year_id uuid REFERENCES public.academic_years(id);
CREATE OR REPLACE FUNCTION public.stamp_result_class() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN
 IF TG_OP='INSERT' THEN SELECT academic_year_id INTO NEW.class_year_id FROM public.students WHERE id=NEW.student_id;
 ELSE NEW.class_year_id:=OLD.class_year_id; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER stamp_result_class BEFORE INSERT OR UPDATE ON public.result_items FOR EACH ROW EXECUTE FUNCTION public.stamp_result_class();
CREATE TRIGGER stamp_result_class BEFORE INSERT OR UPDATE ON public.results FOR EACH ROW EXECUTE FUNCTION public.stamp_result_class();
CREATE OR REPLACE FUNCTION public.return_exam_sheet(_exam uuid,_year uuid,_subject uuid,_teacher uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE e public.exams;
BEGIN
 SELECT * INTO e FROM public.exams WHERE id=_exam FOR UPDATE;
 IF e.id IS NULL OR e.status<>'open' OR NOT public.can(auth.uid(),'results','edit') OR NOT public.can_access_department(auth.uid(),e.department) THEN RAISE EXCEPTION 'Not authorized to return this sheet'; END IF;
 UPDATE public.result_items i SET status='returned' FROM public.students s WHERE i.student_id=s.id AND i.exam_id=_exam AND i.subject_id=_subject AND i.teacher_id=_teacher AND s.academic_year_id=_year;
END $$;
REVOKE ALL ON FUNCTION public.return_exam_sheet(uuid,uuid,uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.return_exam_sheet(uuid,uuid,uuid,uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.exam_teacher_progress(_exam uuid) RETURNS TABLE(year_id uuid,class_name text,teacher_id uuid,teacher_name text,subject_name text,required bigint,submitted bigint) LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT y.id,y.name,t.id,coalesce(t.full_name,'No teacher assigned'),sub.name,count(s.id),count(i.id) FILTER(WHERE i.status IN('submitted','approved') AND i.ca IS NOT NULL AND i.exam IS NOT NULL) FROM public.exams e JOIN public.academic_years y ON y.id=ANY(e.class_year_ids) JOIN public.students s ON s.academic_year_id=y.id AND s.department=e.department AND s.status='active' LEFT JOIN public.subjects sub ON sub.department=e.department AND (sub.academic_year_id IS NULL OR sub.academic_year_id=y.id) LEFT JOIN public.teacher_assignments a ON a.subject_id=sub.id AND a.academic_year_id=y.id LEFT JOIN public.teachers t ON t.id=a.teacher_id AND t.active LEFT JOIN public.result_items i ON i.exam_id=e.id AND i.student_id=s.id AND i.subject_id=sub.id AND i.teacher_id=t.id WHERE e.id=_exam AND public.can(auth.uid(),'results','view') AND public.can_access_department(auth.uid(),e.department) GROUP BY y.id,y.name,t.id,t.full_name,sub.id,sub.name ORDER BY y.name,t.full_name,sub.name;
$$;