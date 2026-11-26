CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own subs select" ON public.push_subscriptions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "own subs insert" ON public.push_subscriptions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "own subs update" ON public.push_subscriptions FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "own subs delete" ON public.push_subscriptions FOR DELETE TO authenticated USING (user_id = auth.uid());

ALTER TABLE public.notifications ADD COLUMN push_status text NOT NULL DEFAULT 'pending';
UPDATE public.notifications SET push_status = 'skipped';

CREATE TABLE public.app_config (key text PRIMARY KEY, value text NOT NULL);
GRANT ALL ON public.app_config TO service_role;
ALTER TABLE public.app_config ENABLE ROW LEVEL SECURITY;
INSERT INTO public.app_config VALUES ('push_dispatch_url', 'https://albanikatsina.lovable.app/api/public/push-dispatch');

CREATE OR REPLACE FUNCTION public.ring_push_dispatch() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE _url text;
BEGIN
  SELECT value INTO _url FROM public.app_config WHERE key = 'push_dispatch_url';
  IF _url IS NOT NULL THEN
    PERFORM net.http_post(url := _url, body := '{}'::jsonb, headers := '{"Content-Type":"application/json"}'::jsonb);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER notifications_push AFTER INSERT ON public.notifications FOR EACH STATEMENT EXECUTE FUNCTION public.ring_push_dispatch();

CREATE OR REPLACE FUNCTION public.notify_all_users(_title text, _body text, _link text) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = '' AS $$
  INSERT INTO public.notifications (user_id, title, body, link)
  SELECT p.id, _title, _body, _link FROM public.profiles p WHERE p.status = 'active';
$$;
REVOKE EXECUTE ON FUNCTION public.notify_all_users(text, text, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.news_notify() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.status = 'published' AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'published') THEN
    PERFORM public.notify_all_users('News: ' || NEW.title, left(coalesce(NEW.description, ''), 180), '/news/' || NEW.id);
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER news_notify AFTER INSERT OR UPDATE OF status ON public.news FOR EACH ROW EXECUTE FUNCTION public.news_notify();

CREATE OR REPLACE FUNCTION public.exam_notify() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.status = 'open' THEN
    PERFORM public.notify_all_users('New exam: ' || NEW.name, 'Exam date ' || to_char(NEW.exam_date, 'DD Mon YYYY') || '. Mark recording has started.', '/app');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER exam_notify AFTER INSERT ON public.exams FOR EACH ROW EXECUTE FUNCTION public.exam_notify();

CREATE OR REPLACE FUNCTION public.payment_awaiting_notify() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF NEW.status = 'awaiting' THEN
    INSERT INTO public.notifications (user_id, title, body, link)
    SELECT DISTINCT r.user_id, 'Payment awaiting review',
      (SELECT s.first_name || ' ' || s.second_name || ' — ' || s.reg_no FROM public.students s WHERE s.id = NEW.student_id) || ' paid ₦' || NEW.amount::text,
      '/app/payments/' || NEW.id
    FROM public.user_roles r WHERE r.role IN ('admin', 'headmaster');
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER payment_awaiting_notify AFTER INSERT ON public.payments FOR EACH ROW EXECUTE FUNCTION public.payment_awaiting_notify();

ALTER PUBLICATION supabase_realtime ADD TABLE public.news, public.exams, public.results, public.result_items, public.payments, public.fee_periods, public.gallery, public.hero_slides, public.programmes, public.staff, public.contacts, public.site_pages, public.notifications, public.students, public.student_forms, public.suggestions, public.teachers, public.subjects;