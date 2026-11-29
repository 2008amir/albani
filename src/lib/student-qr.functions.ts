import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import type { StudentQrDetails } from "./student-qr";
import { REG_NO_RE } from "./school";

export const getStudentQrDetails = createServerFn({ method: "GET" })
  .inputValidator(z.object({ regNo: z.string().trim().toUpperCase().regex(REG_NO_RE) }))
  .handler(async ({ data }): Promise<StudentQrDetails | null> => {
    setResponseHeader("Cache-Control", "no-store");
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    const url = process.env["SUPABASE_URL"] ?? import.meta.env.VITE_SUPABASE_URL;
    if (!key || !url) throw new Error("Student details are temporarily unavailable.");
    const client = createClient<Database>(url, key, {
      auth: { persistSession: false },
      global: { fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      } },
    });
    const result = await client.rpc("student_qr_details", { _reg_no: data.regNo });
    if (result.error) throw new Error("Student details are temporarily unavailable.");
    return result.data as StudentQrDetails | null;
  });