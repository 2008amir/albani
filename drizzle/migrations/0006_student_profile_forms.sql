CREATE TABLE public.student_forms (
  student_id uuid PRIMARY KEY REFERENCES public.students(id) ON DELETE CASCADE,
  first_name text NOT NULL,
  second_name text NOT NULL,
  other_name text,
  date_of_birth date NOT NULL,
  phone text NOT NULL,
  email text,
  guardian_name text NOT NULL,
  guardian_phone text NOT NULL,
  guardian_relationship text NOT NULL,
  guardian_address text NOT NULL,
  address_line1 text NOT NULL,
  address_line2 text,
  address_line3 text,
  parent_undertaking_name text NOT NULL,
  parent_accepted boolean NOT NULL DEFAULT false,
  student_undertaking_name text NOT NULL,
  student_accepted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT student_forms_accepted CHECK (parent_accepted AND student_accepted),
  CONSTRAINT student_forms_rel CHECK (guardian_relationship IN ('Parent','Teacher','Brother','Sister','Family','Neighbour'))
);
GRANT SELECT, INSERT, UPDATE ON public.student_forms TO authenticated;
GRANT ALL ON public.student_forms TO service_role;
ALTER TABLE public.student_forms ENABLE ROW LEVEL SECURITY;
CREATE POLICY "forms read" ON public.student_forms FOR SELECT TO authenticated
  USING (student_id = public.my_student_id() OR public.can(auth.uid(), 'students', 'view'));
CREATE POLICY "forms insert own" ON public.student_forms FOR INSERT TO authenticated
  WITH CHECK (student_id = public.my_student_id());
CREATE POLICY "forms update own" ON public.student_forms FOR UPDATE TO authenticated
  USING (student_id = public.my_student_id()) WITH CHECK (student_id = public.my_student_id());
CREATE TRIGGER student_forms_touch BEFORE UPDATE ON public.student_forms FOR EACH ROW EXECUTE FUNCTION public.touch_updated();
CREATE POLICY "school rules edit" ON public.site_pages FOR UPDATE TO authenticated
  USING (slug = 'school-rules' AND public.can(auth.uid(), 'students', 'edit'))
  WITH CHECK (slug = 'school-rules');