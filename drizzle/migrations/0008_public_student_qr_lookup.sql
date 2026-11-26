CREATE OR REPLACE FUNCTION public.student_qr_details(_reg_no text)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
 SELECT jsonb_build_object(
 'reg_no',s.reg_no,'status',s.status,'first_name',coalesce(f.first_name,s.first_name),
 'middle_name',coalesce(f.second_name,s.second_name),'other_name',coalesce(f.other_name,s.other_name),
 'phone',coalesce(f.phone,s.phone),'address',concat_ws(', ',f.address_line1,f.address_line2,f.address_line3),
 'email',f.email,'guardian_name',f.guardian_name,'guardian_phone',f.guardian_phone,'guardian_address',f.guardian_address,
 'department',s.department,'class_name',y.name,'enrolled_at',s.enrolled_at)
 FROM public.students s LEFT JOIN public.student_forms f ON f.student_id=s.id
 LEFT JOIN public.academic_years y ON y.id=s.academic_year_id
 WHERE s.reg_no=upper(trim(_reg_no)) AND upper(trim(_reg_no)) ~ '^MAK[EIT][0-9]{6}$' LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.student_qr_details(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.student_qr_details(text) TO anon, authenticated, service_role;