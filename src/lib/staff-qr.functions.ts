import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { STAFF_NO_RE, type StaffQrDetails } from "./staff-card";

export const getStaffQrDetails = createServerFn({ method: "GET" })
  .inputValidator(z.object({ staffNo: z.string().trim().toUpperCase().regex(STAFF_NO_RE) }))
  .handler(async ({ data }): Promise<StaffQrDetails | null> => {
    setResponseHeader("Cache-Control", "no-store");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const url = process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
    if (!key || !url) throw new Error("Staff details are temporarily unavailable.");
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    const result = await client.rpc("staff_qr_details", { _staff_no: data.staffNo });
    if (result.error) throw new Error("Staff details are temporarily unavailable.");
    return result.data as StaffQrDetails | null;
  });
