import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Brand } from "@/components/public/PublicLayout";
import { SCHOOL_NAME_AR, studentEmail } from "@/lib/school";
import { signInWithUsername } from "@/lib/auth.functions";

export const Route = createFileRoute("/login")({
  validateSearch: z.object({ redirect: z.string().optional(), tab: z.enum(["student", "staff"]).optional() }),
  head: () => ({ meta: [
    { title: "Portal login — Albani Katsina" }, { name: "description", content: "Sign in to the Albani Katsina school portal." },
    { property: "og:title", content: "Portal login — Albani Katsina" }, { property: "og:description", content: "Sign in to the Albani Katsina school portal." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Login,
});

function friendly(msg: string) {
  if (/banned/i.test(msg)) return "This account is suspended or no longer active. Contact the school office.";
  if (/invalid login/i.test(msg)) return "Incorrect login details.";
  return msg;
}

function Login() {
  const navigate = useNavigate();
  const search = Route.useSearch();
  const tab = search.tab ?? "student";
  const [busy, setBusy] = useState(false);
  const [reg, setReg] = useState("");
  const [sp, setSp] = useState("");
  const [ident, setIdent] = useState("");
  const [pw, setPw] = useState("");
  const [forgot, setForgot] = useState(false);

  const done = () => navigate({ to: "/app" });
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { if (data.session) navigate({ to: "/app", replace: true }); });
  }, [navigate]);

  const studentLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^MAK[EIT]\d{6}$/i.test(reg.trim())) { toast.error("Enter a valid registration number, e.g. MAKI250001"); return; }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: studentEmail(reg), password: sp });
    setBusy(false);
    if (error) { toast.error(friendly(error.message)); return; }
    done();
  };
  const staffLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ident || !pw) { toast.error("Enter your email or username and password"); return; }
    setBusy(true);
    try {
      if (ident.includes("@")) {
        const { error } = await supabase.auth.signInWithPassword({ email: ident.trim(), password: pw });
        if (error) throw new Error(friendly(error.message));
      } else {
        const r = await signInWithUsername({ data: { username: ident, password: pw } });
        if (!r.ok) throw new Error(r.error);
        const { error } = await supabase.auth.setSession({ access_token: r.access_token, refresh_token: r.refresh_token });
        if (error) throw error;
      }
      done();
    } catch (err) { toast.error(err instanceof Error ? err.message : "Sign-in failed"); }
    finally { setBusy(false); }
  };
  const sendReset = async () => {
    if (!z.string().email().safeParse(ident).success) { toast.error("Enter your account email above first"); return; }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(ident.trim(), { redirectTo: `${window.location.origin}/reset-password` });
    setBusy(false);
    if (error) toast.error(error.message); else toast.success("If that email has an account, a reset link has been sent.");
  };

  const isStudent = tab === "student";

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="pattern-geo hidden flex-col justify-between p-12 text-ink-foreground lg:flex">
        <Brand light />
        <div>
          <p dir="rtl" lang="ar" className="font-arabic text-4xl leading-relaxed text-gold">{SCHOOL_NAME_AR}</p>
          <p className="mt-6 max-w-md text-ink-foreground/75">School management portal for administrators, the headmaster, teachers and students.</p>
        </div>
        <Link to="/" className="text-sm text-ink-foreground/70 hover:text-gold">← Back to website</Link>
      </div>
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden"><Brand /></div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{isStudent ? "Students" : "Staff & Teachers"}</p>
          <h1 className="mt-2 text-3xl font-semibold">{isStudent ? "Student sign in" : "Staff sign in"}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Accounts are issued by the school. There is no public registration.</p>

          {isStudent ? (
            <form onSubmit={studentLogin} className="mt-6 space-y-4">
              <div><Label htmlFor="reg">Registration number</Label><Input id="reg" value={reg} onChange={(e) => setReg(e.target.value.toUpperCase())} placeholder="MAKI250001" autoComplete="username" /></div>
              <div><Label htmlFor="sp">Password</Label><Input id="sp" type="password" value={sp} onChange={(e) => setSp(e.target.value)} autoComplete="current-password" /></div>
              <Button className="w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Sign in</Button>
              <p className="text-xs text-muted-foreground">Forgot your password? Ask the school office to reset it.</p>
            </form>
          ) : (
            <form onSubmit={staffLogin} className="mt-6 space-y-4">
              <div><Label htmlFor="id">Email or username</Label><Input id="id" value={ident} onChange={(e) => setIdent(e.target.value)} autoComplete="username" /></div>
              {!forgot && <div><Label htmlFor="pw">Password</Label><Input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" /></div>}
              {forgot ? (
                <div className="space-y-2"><Button type="button" className="w-full" disabled={busy} onClick={sendReset}>Send reset link</Button><button type="button" className="text-sm text-primary" onClick={() => setForgot(false)}>Back to sign in</button></div>
              ) : (
                <><Button className="w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Sign in</Button>
                <button type="button" className="text-sm text-primary hover:underline" onClick={() => setForgot(true)}>Forgot password?</button></>
              )}
            </form>
          )}
          <div className="mt-8 border-t pt-6 text-center">
            <Link to="/" className="text-sm font-medium text-primary hover:underline">← Back to home page</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
