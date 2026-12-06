import { supabase } from "@/integrations/supabase/client";
import type { PortalActionName } from "@/lib/portal-actions";

export const DEFAULT_PORTAL_SERVER_URL = "https://albanikatsina.lovable.app";
const ACTION_PATH = "/api/public/portal-actions";

/** Lovable serves its own API; Vercel and custom domains call the Lovable server directly. */
export function portalApiUrl(origin?: string, configuredUrl?: string): string {
  const configured = configuredUrl?.trim().replace(/\/+$/, "");
  if (configured) return `${configured}${ACTION_PATH}`;

  if (origin) {
    const url = new URL(origin);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (local || url.hostname.endsWith(".lovable.app")) return `${url.origin}${ACTION_PATH}`;
  }
  return `${DEFAULT_PORTAL_SERVER_URL}${ACTION_PATH}`;
}

type ActionResponse<T> = { data: T } | { error: string };

export function portalActionError(action: PortalActionName, message: string) {
  if ((action === "deleteStudent" || action === "deleteAcademicYear") && message === "Please check the information and try again.") {
    return "The live school server has not received the deletion update yet. Publish the updated Lovable app, then try again.";
  }
  return message;
}

export async function callPortalAction<T>(
  action: PortalActionName,
  data?: unknown,
  requireAuth = true,
): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (requireAuth) {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) throw new Error("Your session has expired. Please sign in again.");
    headers.Authorization = `Bearer ${token}`;
  }

  const origin = typeof window === "undefined" ? undefined : window.location.origin;
  let response: Response;
  try {
    response = await fetch(portalApiUrl(origin, import.meta.env.VITE_PORTAL_SERVER_URL), {
      method: "POST",
      headers,
      body: JSON.stringify({ action, ...(data === undefined ? {} : { data }) }),
    });
  } catch {
    throw new Error("Could not reach the secure school server. Check your connection and try again.");
  }

  const payload = await response.json().catch(() => null) as ActionResponse<T> | null;
  if (!response.ok || !payload || "error" in payload) {
    throw new Error(portalActionError(action, payload && "error" in payload ? payload.error : "The server could not complete this action."));
  }
  return payload.data;
}
