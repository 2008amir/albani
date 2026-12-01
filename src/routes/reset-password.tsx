import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  staticData: { sitemap: false },
  head: () => ({ meta: [{ name: "robots", content: "noindex" },
    { title: "Reset password — Albani Katsina" }, { name: "description", content: "Choose a new password for your Albani Katsina account." },
    { property: "og:title", content: "Reset password — Albani Katsina" }, { property: "og:description", content: "Choose a new password." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Reset,
});

function Reset() {
  const nav = useNavigate();
  const [ready, setReady] = useState(false);
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  useEffect(() => {
    if (window.location.hash.includes("type=recovery")) setReady(true);
    const { data } = supabase.auth.onAuthStateChange((e) => { if (e === "PASSWORD_RECOVERY") setReady(true); });
    return () => data.subscription.unsubscribe();
  }, []);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 8) return toast.error("Password must be at least 8 characters");
    if (pw !== pw2) return toast.error("Passwords do not match");
    const { error } = await supabase.auth.updateUser({ password: pw });
    if (error) return toast.error(error.message);
    toast.success("Password updated");
    nav({ to: "/app" });
  };
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <form onSubmit={save} className="card-surface w-full max-w-sm space-y-4 p-6">
        <h1 className="text-2xl font-semibold">Set a new password</h1>
        {!ready ? <p className="text-sm text-muted-foreground">Open this page from the reset link in your email.</p> : <>
          <div><Label>New password</Label><Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} /></div>
          <div><Label>Confirm password</Label><Input type="password" value={pw2} onChange={(e) => setPw2(e.target.value)} /></div>
          <Button className="w-full">Update password</Button></>}
      </form>
    </div>
  );
}
