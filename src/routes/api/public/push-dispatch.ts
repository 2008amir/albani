import { createFileRoute } from "@tanstack/react-router";
import { buildPushPayload } from "@block65/webcrypto-web-push";

// Rung by a database trigger when notifications are inserted. Takes no input and returns no data:
// it only delivers notifications already queued in the database, so an outside caller can do no harm.
export const Route = createFileRoute("/api/public/push-dispatch")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      POST: async () => {
        const { supabaseAdmin: a } = await import("@/integrations/supabase/client.server");
        const vapid = { subject: "mailto:amir@codebreakers.uk", publicKey: process.env["VAPID_PUBLIC_KEY"], privateKey: process.env["VAPID_PRIVATE_KEY"] };
        if (!vapid.publicKey || !vapid.privateKey) return Response.json({ ok: false }, { status: 500 });
        const { data: claimed } = await a.from("notifications").update({ push_status: "sent" }).eq("push_status", "pending").select("id,user_id,title,body,link").limit(1000);
        if (!claimed?.length) return Response.json({ sent: 0 });
        const users = [...new Set(claimed.map((n) => n.user_id))];
        const subs: { id: string; user_id: string; endpoint: string; p256dh: string; auth: string }[] = [];
        for (let i = 0; i < users.length; i += 200) {
          const { data } = await a.from("push_subscriptions").select("*").in("user_id", users.slice(i, i + 200));
          subs.push(...(data ?? []));
        }
        let sent = 0;
        const dead: string[] = [];
        const jobs = claimed.flatMap((n) => subs.filter((s) => s.user_id === n.user_id).map((s) => ({ n, s })));
        for (let i = 0; i < jobs.length; i += 20) {
          await Promise.all(jobs.slice(i, i + 20).map(async ({ n, s }) => {
            try {
              const payload = await buildPushPayload(
                { data: { title: n.title, body: n.body, link: n.link || "/app" }, options: { ttl: 86400, urgency: "high" } },
                { endpoint: s.endpoint, expirationTime: null, keys: { p256dh: s.p256dh, auth: s.auth } },
                vapid,
              );
              const res = await fetch(s.endpoint, payload);
              if (res.status === 404 || res.status === 410) dead.push(s.id);
              else if (res.ok) sent++;
              else console.error(`push failed [${res.status}]: ${await res.text()}`);
            } catch (e) { console.error("push error", e); }
          }));
        }
        if (dead.length) await a.from("push_subscriptions").delete().in("id", dead);
        return Response.json({ sent });
      },
    },
  },
});
