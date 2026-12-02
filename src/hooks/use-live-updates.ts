import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";

const TABLES = ["news", "exams", "results", "result_items", "payments", "fee_periods", "gallery", "hero_slides", "programmes", "staff", "contacts", "site_pages", "notifications", "students", "student_forms", "suggestions", "teachers", "subjects", "headmaster_departments", "payment_accounts", "fee_configs", "teacher_departments", "teacher_assignments"];

/** One app-wide listener: any change the viewer may see refreshes the visible data within a moment. */
export function useLiveUpdates() {
  const qc = useQueryClient();
  const router = useRouter();
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { void qc.invalidateQueries(); void router.invalidate(); }, 250);
    };
    let ch = supabase.channel(`live-${Math.random().toString(36).slice(2)}`);
    for (const table of TABLES) ch = ch.on("postgres_changes", { event: "*", schema: "public", table }, refresh);
    let seen = false;
    ch.subscribe((status) => { if (status === "SUBSCRIBED") { if (seen) refresh(); seen = true; } });
    const { data } = supabase.auth.onAuthStateChange((e, s) => { if (e === "TOKEN_REFRESHED" || e === "SIGNED_IN") void supabase.realtime.setAuth(s?.access_token ?? null); });
    return () => { clearTimeout(timer); data.subscription.unsubscribe(); void supabase.removeChannel(ch); };
  }, [qc, router]);
}
