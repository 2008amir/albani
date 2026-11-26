import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createClient } from "@supabase/supabase-js";

/** Teachers may sign in with their username. The email is resolved server-side and never returned. */
export const signInWithUsername = createServerFn({ method: "POST" })
  .inputValidator((i: unknown) => z.object({ username: z.string().trim().toLowerCase().min(3).max(32), password: z.string().min(1).max(72) }).parse(i))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: t } = await supabaseAdmin.from("teachers").select("email").eq("username", data.username).maybeSingle();
    const fail = { ok: false as const, error: "Invalid username or password" };
    if (!t) return fail;
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const sb = createClient(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization"); h.set("apikey", key); return fetch(input, { ...init, headers: h }); } },
    });
    const { data: s, error } = await sb.auth.signInWithPassword({ email: t.email, password: data.password });
    if (error || !s.session) return { ok: false as const, error: error?.message?.includes("banned") ? "This account is deactivated." : "Invalid username or password" };
    return { ok: true as const, access_token: s.session.access_token, refresh_token: s.session.refresh_token };
  });
