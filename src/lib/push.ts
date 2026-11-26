import { supabase } from "@/integrations/supabase/client";

export const VAPID_PUBLIC_KEY = "BGg-qBAEhixsvpAGaR1tiK_KG0iYiAUIoGfNRPmo93UCqsJ4jmBysDTlTroxa9JW5Pglv7vOK1YoYJLEBY5SEeI";

export type PushResult = "on" | "unsupported" | "open-in-new-tab" | "denied" | "error";

export function pushSupported() {
  return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}
export const inIframe = () => typeof window !== "undefined" && window.top !== window.self;

function keyBytes(b64: string) {
  const s = atob((b64 + "=".repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

async function registration() {
  return (await navigator.serviceWorker.getRegistration("/push-sw.js")) ?? navigator.serviceWorker.register("/push-sw.js");
}

export async function currentPushState(): Promise<boolean> {
  if (!pushSupported() || Notification.permission !== "granted") return false;
  const reg = await navigator.serviceWorker.getRegistration("/push-sw.js");
  return !!(await reg?.pushManager.getSubscription());
}

/** Call from a click: browsers ignore permission prompts without a user gesture. */
export async function enablePush(userId: string): Promise<PushResult> {
  if (!pushSupported()) return "unsupported";
  if (inIframe()) return "open-in-new-tab";
  const perm = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
  if (perm !== "granted") return "denied";
  try {
    const reg = await registration();
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(VAPID_PUBLIC_KEY) }));
    const j = sub.toJSON();
    const { error } = await supabase.from("push_subscriptions").upsert({ user_id: userId, endpoint: sub.endpoint, p256dh: j.keys?.["p256dh"] ?? "", auth: j.keys?.["auth"] ?? "" }, { onConflict: "endpoint" });
    if (error) throw error;
    return "on";
  } catch (e) { console.error(e); return "error"; }
}

export async function disablePush() {
  const reg = pushSupported() ? await navigator.serviceWorker.getRegistration("/push-sw.js") : undefined;
  const sub = await reg?.pushManager.getSubscription();
  if (sub) { await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint); await sub.unsubscribe(); }
}

export const PUSH_MESSAGES: Record<Exclude<PushResult, "on">, string> = {
  unsupported: "This browser does not support notifications. On iPhone, add the site to your Home Screen first.",
  "open-in-new-tab": "Open the site in its own browser tab to allow notifications.",
  denied: "Notifications are blocked. Allow them in your browser's site settings, then try again.",
  error: "Could not turn on notifications. Please try again.",
};
