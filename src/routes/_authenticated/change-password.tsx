import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/change-password")({
  staticData: { sitemap: false }, component: ChangePassword });

function ChangePassword() {
  const { data: me } = useMe();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [cur, setCur] = useState("");
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return toast.error("New password must be at least 8 characters");
    if (pw === "General002") return toast.error("Choose a password different from the initial one");
    if (pw !== pw2) return toast.error("Passwords do not match");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw, current_password: cur } as any);
    if (error) { setBusy(false); return toast.error(error.message); }
    await supabase.from("profiles").update({ must_change_password: false }).eq("id", me!.id);
    await qc.invalidateQueries({ queryKey: ["me"] });
    setBusy(false);
    toast.success("Password changed");
    nav({ to: "/app" });
  };
  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary/40 p-6">
      <form onSubmit={save} className="card-surface w-full max-w-sm space-y-4 p-6">
        <button type="button" onClick={() => (window.history.length > 1 ? window.history.back() : nav({ to: "/app" }))} className="text-sm font-medium text-primary hover:underline">← Back</button>
        <h1 className="text-2xl font-semibold">Change your password</h1>
        
        <div><Label htmlFor="cur">Current password</Label><Input id="cur" type="password" value={cur} onChange={(e) => setCur(e.target.value)} /></div>
        <div><Label htmlFor="npw">New password</Label><Input id="npw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
        <div><Label htmlFor="npw2">Confirm new password</Label><Input id="npw2" type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
        <Button className="w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save password</Button>
      </form>
    </div>
  );
}
