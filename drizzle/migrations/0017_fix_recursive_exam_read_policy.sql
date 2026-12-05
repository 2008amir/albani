CREATE OR REPLACE FUNCTION public.has_my_exam_result(_exam uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.results r WHERE r.exam_id = _exam AND r.student_id = public.my_student_id()) $$;
REVOKE ALL ON FUNCTION public.has_my_exam_result(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_my_exam_result(uuid) TO authenticated, service_role;
ALTER POLICY "exams read" ON public.exams TO authenticated USING (public.can(auth.uid(), 'results', 'view') OR public.teacher_has_dept(department) OR (status = 'published' AND public.has_my_exam_result(id)));