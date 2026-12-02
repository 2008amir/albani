import { assetUrl } from "@/lib/asset-url";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, TableWrap, StatusBadge, Confirm, errMsg, portalHead } from "@/components/app/bits";
import { ImageField } from "@/components/app/ImageField";
import { LazyRichEditor } from "@/components/editor/LazyRichEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { createHeadmaster, listHeadmasters, setHeadmasterStatus, resetUserPassword } from "@/lib/admin.functions";
import { DEPARTMENTS, deptLabel, fmtDateTime, type Department } from "@/lib/school";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { removeMedia } from "@/lib/media";

export const Route = createFileRoute("/_authenticated/app/settings")({
  staticData: { sitemap: false },
  head: () => portalHead("School settings", "Manage department headmaster accounts and school settings at Albani Katsina."),
  component: () => <RoleGate roles={["admin"]}><Settings /></RoleGate>,
});

function Settings() {
  return (
    <div>
      <PageHeader title="Settings" subtitle="Administrator-only configuration" />
      <Tabs defaultValue="perms">
        <TabsList className="mb-4 flex-wrap h-auto"><TabsTrigger value="perms">Headmaster permissions</TabsTrigger><TabsTrigger value="hm">Headmaster accounts</TabsTrigger><TabsTrigger value="about">About page</TabsTrigger><TabsTrigger value="hero">Homepage slides</TabsTrigger><TabsTrigger value="audit">Audit log</TabsTrigger></TabsList>
        <TabsContent value="perms"><Permissions /></TabsContent>
        <TabsContent value="hm"><Headmasters /></TabsContent>
        <TabsContent value="about"><AboutEditor /></TabsContent>
        <TabsContent value="hero"><HeroSlides /></TabsContent>
        <TabsContent value="audit"><Audit /></TabsContent>
      </Tabs>
    </div>
  );
}

const ACTIONS = ["view", "add", "edit", "delete", "publish", "verify"] as const;
const MODULE_LABEL: Record<string, string> = { dashboard: "Dashboard & reports", teachers: "Teachers & subjects", students: "Students", results: "Results", fees: "School fee", registration_fees: "Registration fees (retired)", contacts: "Contacts", suggestions: "Suggestions", staff: "Staff directory", gallery: "Gallery & slides", programmes: "Programmes", news: "News", academic_years: "Academic years" };

function Permissions() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["hm-perms"], queryFn: async () => (await supabase.from("headmaster_permissions").select("*")).data ?? [] });
  if (isLoading) return <Loading />;
  const map = new Map((data ?? []).map((p) => [`${p.module}:${p.action}`, p.allowed]));
  const set = async (module: string, action: string, allowed: boolean) => {
    const { error } = await supabase.from("headmaster_permissions").update({ allowed, updated_at: new Date().toISOString() }).eq("module", module).eq("action", action);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["hm-perms"] });
  };
  return (
    <TableWrap><Table><TableHeader><TableRow><TableHead>Module</TableHead>{ACTIONS.map((a) => <TableHead key={a} className="capitalize text-center">{a}</TableHead>)}</TableRow></TableHeader>
      <TableBody>{Object.keys(MODULE_LABEL).map((m) => (
        <TableRow key={m}><TableCell className="font-medium">{MODULE_LABEL[m]}</TableCell>
          {ACTIONS.map((a) => <TableCell key={a} className="text-center"><Checkbox aria-label={`${m} ${a}`} checked={!!map.get(`${m}:${a}`)} onCheckedChange={(v) => set(m, a, !!v)} /></TableCell>)}</TableRow>))}</TableBody></Table></TableWrap>
  );
}

function Headmasters() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["headmasters"], queryFn: () => listHeadmasters() });
  const [f, setF] = useState({ full_name: "", email: "", password: "", department: "" as Department | "" });
  const [busy, setBusy] = useState(false);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.department) return toast.error("Choose a department");
    setBusy(true);
    try { await createHeadmaster({ data: f }); toast.success("Headmaster account created"); setF({ full_name: "", email: "", password: "", department: "" }); qc.invalidateQueries({ queryKey: ["headmasters"] }); }
    catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const toggle = async (h: any) => {
    try { await setHeadmasterStatus({ data: { user_id: h.id, active: h.status !== "active" } }); qc.invalidateQueries({ queryKey: ["headmasters"] }); toast.success("Updated"); }
    catch (err) { toast.error(errMsg(err)); }
  };
  const reset = async (h: any) => {
    const pw = window.prompt("New password (at least 8 characters)");
    if (!pw) return;
    try { await resetUserPassword({ data: { user_id: h.id, password: pw, kind: "headmaster" } }); toast.success("Password reset"); } catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <form onSubmit={create} className="card-surface space-y-3 p-5">
        <h2 className="font-semibold">Create headmaster</h2>
        <div><Label>Department</Label><Select value={f.department} onValueChange={(v) => setF({ ...f, department: v as Department })}><SelectTrigger><SelectValue placeholder="Choose department" /></SelectTrigger><SelectContent>{DEPARTMENTS.map((d) => <SelectItem key={d.value} value={d.value} disabled={data?.some((h) => h.department === d.value)}>{d.label}{data?.some((h) => h.department === d.value) ? " — assigned" : ""}</SelectItem>)}</SelectContent></Select></div>
        <div><Label>Full name</Label><Input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
        <div><Label>Email</Label><Input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
        <div><Label>Password</Label><Input required type="password" minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /></div>
        <Button className="w-full" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Create account</Button>
      </form>
      <div className="lg:col-span-2">{isLoading ? <Loading /> : (
        <TableWrap><Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Department</TableHead><TableHead>Status</TableHead><TableHead /></TableRow></TableHeader>
          <TableBody>{!data?.length ? <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No headmaster accounts</TableCell></TableRow> : data.map((h: any) => (
            <TableRow key={h.id}><TableCell className="font-medium">{h.full_name}</TableCell><TableCell>{h.email}</TableCell><TableCell>{deptLabel(h.department)}</TableCell><TableCell><StatusBadge status={h.status} /></TableCell>
              <TableCell className="space-x-1 text-right"><Button size="sm" variant="ghost" onClick={() => reset(h)}>Reset password</Button><Button size="sm" variant="ghost" onClick={() => toggle(h)}>{h.status === "active" ? "Suspend" : "Reactivate"}</Button></TableCell></TableRow>))}</TableBody></Table></TableWrap>)}</div>
    </div>
  );
}

function AboutEditor() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["page", "about"], queryFn: async () => (await supabase.from("site_pages").select("*").eq("slug", "about").single()).data });
  const [title, setTitle] = useState(""); const [html, setHtml] = useState("");
  useEffect(() => { if (data) { setTitle(data.title); setHtml(data.content_html); } }, [data]);
  if (isLoading) return <Loading />;
  const save = async () => {
    const { error } = await supabase.from("site_pages").update({ title, content_html: html, updated_at: new Date().toISOString() }).eq("slug", "about");
    if (error) return toast.error(error.message);
    toast.success("About page saved"); qc.invalidateQueries({ queryKey: ["page", "about"] });
  };
  return (
    <div className="space-y-4">
      <div><Label>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} /></div>
      <LazyRichEditor value={html} onChange={setHtml} />
      <Button onClick={save}>Save About page</Button>
    </div>
  );
}

function HeroSlides() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["hero-admin"], queryFn: async () => (await supabase.from("hero_slides").select("*").order("sort_order").order("created_at")).data ?? [] });
  const [url, setUrl] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const refresh = () => { qc.invalidateQueries({ queryKey: ["hero-admin"] }); qc.invalidateQueries({ queryKey: ["hero-slides"] }); };
  const add = async () => {
    if (!url) return toast.error("Upload an image first");
    const { error } = await supabase.from("hero_slides").insert({ image_url: url, caption, sort_order: (data?.length ?? 0) + 1 });
    if (error) return toast.error(error.message);
    setUrl(null); setCaption(""); refresh(); toast.success("Slide added");
  };
  const del = async (s: any) => { const { error } = await supabase.from("hero_slides").delete().eq("id", s.id); if (error) return toast.error(error.message); await removeMedia(s.image_url); refresh(); };
  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="card-surface space-y-3 p-5"><h2 className="font-semibold">Add homepage slide</h2><p className="text-xs text-muted-foreground">Use real school photographs. Slides rotate every 3 seconds.</p>
        <ImageField folder="hero" crop={16 / 9} value={url} onChange={setUrl} /><div><Label>Caption</Label><Input value={caption} onChange={(e) => setCaption(e.target.value)} /></div><Button onClick={add}><Plus className="h-4 w-4" />Add slide</Button></div>
      <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">{isLoading ? <Loading /> : !data?.length ? <p className="text-sm text-muted-foreground">No slides yet — the homepage shows a plain branded banner.</p> : data.map((s) => (
        <div key={s.id} className="card-surface overflow-hidden"><img src={assetUrl(s.image_url)} alt="" className="aspect-video w-full object-cover" /><div className="flex items-center justify-between p-3 text-sm"><span>{s.caption || "—"}</span>
          <Confirm title="Remove slide?" destructive confirmLabel="Remove" onConfirm={() => del(s)} trigger={<Button size="icon" variant="ghost" aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>} /></div></div>))}</div>
    </div>
  );
}

function Audit() {
  const [page, setPage] = useState(0);
  const { data, isLoading } = useQuery({ queryKey: ["audit", page], queryFn: async () => (await supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).range(page * 50, page * 50 + 49)).data ?? [] });
  const { data: names } = useQuery({
    enabled: !!data?.length, queryKey: ["audit-names", data?.map((d) => d.actor_id).join()],
    queryFn: async () => { const ids = [...new Set((data ?? []).map((d) => d.actor_id).filter(Boolean))] as string[]; const { data: p } = await supabase.from("profiles").select("id, full_name, email").in("id", ids); return new Map((p ?? []).map((x) => [x.id, x.full_name || x.email])); },
  });
  if (isLoading) return <Loading />;
  return (
    <div>
      <TableWrap><Table><TableHeader><TableRow><TableHead>When</TableHead><TableHead>User</TableHead><TableHead>Action</TableHead><TableHead>Record</TableHead><TableHead>Change</TableHead></TableRow></TableHeader>
        <TableBody>{(data ?? []).map((a) => (
          <TableRow key={a.id}><TableCell className="whitespace-nowrap text-xs">{fmtDateTime(a.created_at)}</TableCell><TableCell className="text-xs">{a.actor_id ? names?.get(a.actor_id) ?? "—" : "System"}</TableCell><TableCell className="text-xs">{a.action}</TableCell><TableCell className="text-xs">{a.table_name}</TableCell>
            <TableCell><details className="text-xs"><summary className="cursor-pointer text-primary">View</summary><pre className="mt-1 max-w-md overflow-auto whitespace-pre-wrap rounded bg-muted p-2">{JSON.stringify({ before: a.old_value, after: a.new_value }, null, 1)}</pre></details></TableCell></TableRow>))}</TableBody></Table></TableWrap>
      <div className="mt-3 flex justify-end gap-2"><Button size="sm" variant="outline" disabled={!page} onClick={() => setPage(page - 1)}>Newer</Button><Button size="sm" variant="outline" disabled={(data?.length ?? 0) < 50} onClick={() => setPage(page + 1)}>Older</Button></div>
    </div>
  );
}
