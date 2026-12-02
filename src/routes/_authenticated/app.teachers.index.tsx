import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { Plus, Search, Loader2, Copy } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, EmptyState, TableWrap, StatusBadge, errMsg, FilterToolbar, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DEPARTMENTS, type Department } from "@/lib/school";
import { createTeacher } from "@/lib/admin.functions";
import { useMe, canDo } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

export const Route = createFileRoute("/_authenticated/app/teachers/")({
  staticData: { sitemap: false },
  head: () => portalHead("Teachers", "Manage Albani Katsina teacher accounts, departments and teaching assignments."),
  validateSearch: z.object({ dept: z.enum(["islamiyya", "tahfiz", "extra"]).optional() }),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="teachers"><Teachers /></RoleGate>,
});

const code = (ds: string[]) => DEPARTMENTS.filter((d) => ds.includes(d.value)).map((d) => d.teacherCode).join(" & ") || "—";

function Teachers() {
  const { dept: selectedDept } = Route.useSearch();
  const nav = Route.useNavigate();
  const { data: me } = useMe();
  const dept = me?.primaryRole === "headmaster" ? me.headmasterDepartment ?? undefined : selectedDept;
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["teachers", q, dept],
    queryFn: async () => {
      let query = supabase.from("teachers").select("*, teacher_departments" + (dept ? "!inner" : "") + "(department)").order("full_name");
      if (dept) query = query.eq("teacher_departments.department", dept);
      if (q.trim()) query = query.or(`full_name.ilike.%${q.trim()}%,username.ilike.%${q.trim()}%,email.ilike.%${q.trim()}%`);
      const { data, error } = await query;
      if (error) throw error;
      return data as any[];
    },
  });
  return (
    <div>
      <PageHeader title="Teachers" subtitle="Teacher accounts, departments and assignments"
        actions={canDo(me, "teachers", "add") && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add teacher</Button>} />
      <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search name, username or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>}>
        <Select value={dept ?? "all"} onValueChange={(v) => nav({ search: { dept: v === "all" ? undefined : (v as Department) } })}>
          <SelectTrigger className="sm:w-52"><SelectValue /></SelectTrigger>
          <SelectContent>{me?.primaryRole !== "headmaster" && <SelectItem value="all">All departments</SelectItem>}{departmentOptions(me).map((d) => <SelectItem key={d.value} value={d.value}>{d.teacherCode} — {d.label}</SelectItem>)}</SelectContent>
        </Select>
      </FilterToolbar>
      {isLoading ? <Loading /> : error ? <ErrorState error={error} /> : !data?.length ? (
        <EmptyState title="No teachers found" body={q || dept ? "Try a different search or filter." : "Add the first teacher account."} />
      ) : (
        <TableWrap>
          <Table>
            <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Username</TableHead><TableHead>Email</TableHead><TableHead>Category</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>
              {data.map((t) => (
                <TableRow key={t.id} className="cursor-pointer" onClick={() => nav({ to: "/app/teachers/$id", params: { id: t.id } })}>
                  <TableCell className="font-medium"><Link to="/app/teachers/$id" params={{ id: t.id }} className="hover:text-primary">{t.full_name}</Link></TableCell>
                  <TableCell>{t.username}</TableCell><TableCell>{t.email}</TableCell>
                  <TableCell><Badge variant="secondary">{code(t.teacher_departments.map((d: any) => d.department))}</Badge></TableCell>
                  <TableCell><StatusBadge status={t.active ? "active" : "suspended"} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableWrap>
      )}
      <AddTeacher open={open} onOpenChange={setOpen} />
    </div>
  );
}

function AddTeacher({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const empty = { full_name: "", username: "", email: "", password: "", departments: [] as Department[] };
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<null | { username: string; email: string; password: string }>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.departments.length) return toast.error("Choose at least one category");
    setBusy(true);
    try {
      const r = await createTeacher({ data: f });
      setCreated({ username: r.username, email: r.email, password: f.password });
      setF(empty);
      qc.invalidateQueries({ queryKey: ["teachers"] });
      toast.success("Teacher account created");
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  const toggle = (d: Department) => setF({ ...f, departments: f.departments.includes(d) ? f.departments.filter((x) => x !== d) : [...f.departments, d] });
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setCreated(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{created ? "Account created" : "Add teacher"}</DialogTitle></DialogHeader>
        {created ? (
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">Share these sign-in details privately with the teacher. The password will not be shown again.</p>
            {[["Username", created.username], ["Email", created.email], ["Password", created.password]].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between rounded border border-border px-3 py-2"><span className="text-muted-foreground">{k}</span><span className="flex items-center gap-2 font-mono">{v}<button aria-label={`Copy ${k}`} onClick={() => { navigator.clipboard.writeText(v!); toast.success("Copied"); }}><Copy className="h-3.5 w-3.5" /></button></span></div>
            ))}
            <DialogFooter><Button onClick={() => { setCreated(null); onOpenChange(false); }}>Done</Button></DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div><Label>Full name</Label><Input required value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></div>
            <div><Label>Categories</Label>
              <div className="mt-2 flex flex-wrap gap-4">{departmentOptions(me).map((d) => (
                <label key={d.value} className="flex items-center gap-2 text-sm"><Checkbox checked={f.departments.includes(d.value)} onCheckedChange={() => toggle(d.value)} />{d.teacherCode} — {d.label}</label>
              ))}</div>
              <p className="mt-1 text-xs text-muted-foreground">Selected: {code(f.departments)}</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Username</Label><Input required value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase() })} /></div>
              <div><Label>Email</Label><Input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></div>
            </div>
            <div><Label>Password</Label><Input required minLength={8} type="text" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} /><p className="mt-1 text-xs text-muted-foreground">At least 8 characters.</p></div>
            <DialogFooter><Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Create account</Button></DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
