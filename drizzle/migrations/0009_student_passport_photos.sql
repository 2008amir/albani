ALTER TABLE public.students ADD COLUMN IF NOT EXISTS photo_path text;

CREATE OR REPLACE FUNCTION public.set_my_photo(_path text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sid uuid := public.my_student_id();
BEGIN
  IF sid IS NULL THEN RAISE EXCEPTION 'Not a student'; END IF;
  IF _path IS NULL OR _path NOT LIKE 'student-photos/' || sid::text || '/%' THEN RAISE EXCEPTION 'Invalid photo path'; END IF;
  UPDATE public.students SET photo_path = _path WHERE id = sid;
END $$;
REVOKE ALL ON FUNCTION public.set_my_photo(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_my_photo(text) TO authenticated;

CREATE POLICY "student photo upload" ON storage.objects FOR INSERT TO authenticated WITH CHECK (
  bucket_id = 'media' AND (storage.foldername(name))[1] = 'student-photos'
  AND public.my_student_id() IS NOT NULL AND (storage.foldername(name))[2] = public.my_student_id()::text);

CREATE OR REPLACE FUNCTION public.student_qr_details(_reg_no text)
 RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
 SELECT jsonb_build_object(
 'reg_no',s.reg_no,'status',s.status,'first_name',coalesce(f.first_name,s.first_name),
 'middle_name',coalesce(f.second_name,s.second_name),'other_name',coalesce(f.other_name,s.other_name),
 'phone',coalesce(f.phone,s.phone),'address',concat_ws(', ',f.address_line1,f.address_line2,f.address_line3),
 'email',f.email,'guardian_name',f.guardian_name,'guardian_phone',f.guardian_phone,'guardian_address',f.guardian_address,
 'department',s.department,'class_name',y.name,'enrolled_at',s.enrolled_at,'photo_path',s.photo_path)
 FROM public.students s LEFT JOIN public.student_forms f ON f.student_id=s.id
 LEFT JOIN public.academic_years y ON y.id=s.academic_year_id
 WHERE s.reg_no=upper(trim(_reg_no)) AND upper(trim(_reg_no)) ~ '^MAK[EIT][0-9]{6}$' LIMIT 1;
$function$;