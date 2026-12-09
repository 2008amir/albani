CREATE SEQUENCE public.staff_no_seq;

CREATE TABLE public.staff_cards (
  user_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  staff_no text NOT NULL UNIQUE DEFAULT ('STF' || lpad(nextval('public.staff_no_seq')::text, 4, '0')),
  phone text,
  photo_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER SEQUENCE public.staff_no_seq OWNED BY public.staff_cards.staff_no;
GRANT ALL ON public.staff_cards TO service_role;
GRANT USAGE, SELECT ON SEQUENCE public.staff_no_seq TO service_role;
ALTER TABLE public.staff_cards ENABLE ROW LEVEL SECURITY;
-- No policies on purpose: all reads and writes go through the SECURITY DEFINER functions below.

INSERT INTO public.staff_cards(user_id)
SELECT p.id FROM public.profiles p
WHERE EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = p.id AND r.role IN ('admin','headmaster','teacher'))
ORDER BY p.created_at, p.id;

CREATE OR REPLACE FUNCTION public.ensure_staff_card() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IN ('admin','headmaster','teacher')
     AND EXISTS (SELECT 1 FROM public.profiles WHERE id = NEW.user_id)
     AND NOT EXISTS (SELECT 1 FROM public.staff_cards WHERE user_id = NEW.user_id) THEN
    INSERT INTO public.staff_cards(user_id) VALUES (NEW.user_id) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.ensure_staff_card() FROM public, anon, authenticated;
CREATE TRIGGER user_roles_ensure_staff_card AFTER INSERT OR UPDATE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.ensure_staff_card();

CREATE OR REPLACE FUNCTION public.staff_id_cards()
RETURNS TABLE(user_id uuid, staff_no text, full_name text, title text, departments public.department[], phone text, photo_path text, enrolled_at timestamptz, status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.id, c.staff_no,
    COALESCE(NULLIF(p.full_name, ''), t.full_name, p.email, ''),
    r.title,
    COALESCE(CASE r.title
      WHEN 'headmaster' THEN (SELECT array_agg(h.department) FROM public.headmaster_departments h WHERE h.user_id = p.id)
      WHEN 'teacher' THEN (SELECT array_agg(td.department ORDER BY td.department) FROM public.teacher_departments td WHERE td.teacher_id = t.id)
    END, '{}')::public.department[],
    c.phone, c.photo_path, p.created_at, p.status::text
  FROM public.staff_cards c
  JOIN public.profiles p ON p.id = c.user_id
  JOIN LATERAL (
    SELECT CASE WHEN bool_or(ur.role = 'admin') THEN 'admin' WHEN bool_or(ur.role = 'headmaster') THEN 'headmaster' WHEN bool_or(ur.role = 'teacher') THEN 'teacher' END AS title
    FROM public.user_roles ur WHERE ur.user_id = p.id
  ) r ON r.title IS NOT NULL
  LEFT JOIN public.teachers t ON t.user_id = p.id
  WHERE auth.uid() IS NOT NULL AND (
    p.id = auth.uid()
    OR public.has_role(auth.uid(), 'admin')
    OR (public.has_role(auth.uid(), 'headmaster') AND public.can(auth.uid(), 'teachers', 'view') AND r.title = 'teacher'
        AND EXISTS (SELECT 1 FROM public.teacher_departments td
                    JOIN public.headmaster_departments h ON h.department = td.department
                    JOIN public.profiles hp ON hp.id = h.user_id
                    WHERE td.teacher_id = t.id AND h.user_id = auth.uid() AND hp.status = 'active'))
  )
  ORDER BY 3;
$$;
REVOKE ALL ON FUNCTION public.staff_id_cards() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_id_cards() TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.set_my_staff_profile(_phone text, _photo_path text DEFAULT NULL) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); ph text := NULLIF(btrim(COALESCE(_phone, '')), '');
BEGIN
  IF uid IS NULL OR NOT EXISTS (SELECT 1 FROM public.staff_cards WHERE user_id = uid) THEN RAISE EXCEPTION 'Not a staff member'; END IF;
  IF ph IS NOT NULL AND ph !~ '^[0-9+() -]{7,20}$' THEN RAISE EXCEPTION 'Enter a valid phone number'; END IF;
  IF _photo_path IS NOT NULL AND _photo_path NOT LIKE 'staff-photos/' || uid::text || '/%' THEN RAISE EXCEPTION 'Invalid photo path'; END IF;
  UPDATE public.staff_cards SET phone = ph, photo_path = COALESCE(_photo_path, photo_path), updated_at = now() WHERE user_id = uid;
END $$;
REVOKE ALL ON FUNCTION public.set_my_staff_profile(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_my_staff_profile(text, text) TO authenticated;

CREATE OR REPLACE FUNCTION public.staff_qr_details(_staff_no text) RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT jsonb_build_object('staff_no', c.staff_no, 'full_name', COALESCE(NULLIF(p.full_name, ''), t.full_name, ''),
    'title', r.title, 'status', p.status, 'enrolled_at', p.created_at, 'photo_path', c.photo_path,
    'departments', COALESCE(CASE r.title
      WHEN 'headmaster' THEN (SELECT jsonb_agg(h.department) FROM public.headmaster_departments h WHERE h.user_id = p.id)
      WHEN 'teacher' THEN (SELECT jsonb_agg(td.department ORDER BY td.department) FROM public.teacher_departments td WHERE td.teacher_id = t.id)
    END, '[]'::jsonb))
  FROM public.staff_cards c
  JOIN public.profiles p ON p.id = c.user_id
  JOIN LATERAL (
    SELECT CASE WHEN bool_or(ur.role = 'admin') THEN 'admin' WHEN bool_or(ur.role = 'headmaster') THEN 'headmaster' WHEN bool_or(ur.role = 'teacher') THEN 'teacher' END AS title
    FROM public.user_roles ur WHERE ur.user_id = p.id
  ) r ON r.title IS NOT NULL
  LEFT JOIN public.teachers t ON t.user_id = p.id
  WHERE c.staff_no = upper(btrim(_staff_no)) AND upper(btrim(_staff_no)) ~ '^STF[0-9]{4,9}$' LIMIT 1;
$$;
REVOKE ALL ON FUNCTION public.staff_qr_details(text) FROM public;
GRANT EXECUTE ON FUNCTION public.staff_qr_details(text) TO anon, authenticated, service_role;

CREATE POLICY "staff photo upload" ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = 'staff-photos'
  AND (storage.foldername(name))[2] = (SELECT auth.uid())::text
  AND (public.has_role((SELECT auth.uid()), 'admin') OR public.has_role((SELECT auth.uid()), 'headmaster') OR public.has_role((SELECT auth.uid()), 'teacher')));