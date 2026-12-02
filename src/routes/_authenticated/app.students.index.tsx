import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { LazyRichEditor } from "@/components/editor/LazyRichEditor";
import { useState } from "react";
import { z } from "zod";
import { Plus, Loader2, Copy, KeyRound, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, errMsg, Confirm, portalHead } from "@/components/app/bits";
import { StudentList } from "@/components/app/StudentList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEPARTMENTS, regPrefix, STUDENT_INITIAL_PASSWORD, type Department } from "@/lib/school";
import { createStudent, resetAllStudentPasswords } from "@/lib/admin.functions";
import { useYears } from "@/lib/queries";
import { useMe, canDo } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

export const Route = createFileRoute("/_authenticated/app/students/")({
  staticData: { sitemap: false },
  head: () => portalHead("Students", "Manage student records and department enrolment at Albani Katsina."),
  validateSearch: z.object({ dept: z.enum(["islamiyya", "tahfiz", "extra"]).optional() }),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="students"><Students /></RoleGate>,
});

function Students() {
  const { dept } = Route.useSearch();
  const nav = Route.useNavigate();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  const [resetting, setResetting] = useState(false);
  const resetAll = async () => {
    setResetting(true);
    try {
      const r = await resetAllStudentPasswords();
      if (r.failed) toast.warning(`${r.done} passwords reset, ${r.failed} failed`); else toast.success(`${r.done} student passwords reset to ${STUDENT_INITIAL_PASSWORD}`);
    } catch (e) { toast.error(errMsg(e)); } finally { setResetting(false); }
  };
  return (
    <div>
      <PageHeader title="Students" subtitle="Ordered by registration number"
        actions={<>
          {me?.primaryRole === "admin" && <RulesEditor />}
          {canDo(me, "students", "edit") && <Confirm title="Reset all student passwords?" body={`Are you really sure you want to reset ${me?.primaryRole === "headmaster" ? "every student in your department" : "every student"}'s password to the default (${STUDENT_INITIAL_PASSWORD})? This cannot be undone.`} destructive confirmLabel="Reset all" onConfirm={resetAll}
            trigger={<Button variant="outline" disabled={resetting}>{resetting ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}Reset pass to general</Button>} />}
          {canDo(me, "students", "add") && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add student</Button>}
        </>} />
      <StudentList status="active" dept={dept} onDept={(d) => nav({ search: { dept: d as Department | undefined } })} />
      <AddStudent open={open} onOpenChange={setOpen} />
    </div>
  );
}

function AddStudent({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data: years } = useYears();
  const empty = { first_name: "", second_name: "", other_name: "", department: "" as Department | "", academic_year_id: "", phone: "" };
  const [f, setF] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const year = years?.find((y) => y.id === f.academic_year_id);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.department || !f.academic_year_id) return toast.error("Choose department and academic year");
    setBusy(true);
    try {
      const r = await createStudent({ data: { ...f, department: f.department } });
      setDone(r.reg_no); setF(empty);
      qc.invalidateQueries({ queryKey: ["students"] });
      toast.success(`Student registered: ${r.reg_no}`);
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setDone(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{done ? "Student registered" : "Register student"}</DialogTitle></DialogHeader>
        {done ? (
          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between rounded border border-border px-3 py-2"><span className="text-muted-foreground">Registration number</span><span className="flex items-center gap-2 font-mono font-semibold">{done}<button aria-label="Copy" onClick={() => { navigator.clipboard.writeText(done); toast.success("Copied"); }}><Copy className="h-3.5 w-3.5" /></button></span></div>
            <div className="flex items-center justify-between rounded border border-border px-3 py-2"><span className="text-muted-foreground">Initial password</span><span className="font-mono">{STUDENT_INITIAL_PASSWORD}</span></div>
            <p className="text-muted-foreground">The student must change this password at first sign-in.</p>
            <DialogFooter><Button variant="outline" onClick={() => setDone(null)}>Register another</Button><Button onClick={() => { setDone(null); onOpenChange(false); }}>Done</Button></DialogFooter>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>First name</Label><Input required value={f.first_name} onChange={(e) => setF({ ...f, first_name: e.target.value })} /></div>
              <div><Label>Second name</Label><Input required value={f.second_name} onChange={(e) => setF({ ...f, second_name: e.target.value })} /></div>
            </div>
            <div><Label>Other name (optional)</Label><Input value={f.other_name} onChange={(e) => setF({ ...f, other_name: e.target.value })} /></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><Label>Department</Label><Select value={f.department} onValueChange={(v) => setF({ ...f, department: v as Department })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{departmentOptions(me).map((d) => <SelectItem key={d.value} value={d.value}>{d.studentCode} — {d.label}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Academic year</Label><Select value={f.academic_year_id} onValueChange={(v) => setF({ ...f, academic_year_id: v })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select></div>
            </div>
            {years?.length === 0 && <p className="text-xs text-destructive">Create an academic year first on the Academic Years page.</p>}
            <div><Label>Phone (optional)</Label><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div className="rounded border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">Registration number: <span className="font-mono text-foreground">{f.department && year ? `${regPrefix(f.department)}${year.code_new}####` : "generated on save"}</span></div>
            <DialogFooter><Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Register</Button></DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RulesEditor() {
  const [open, setOpen] = useState(false);
  const [html, setHtml] = useState<string | null>(null);
  const { data } = useQuery({ queryKey: ["page", "school-rules"], enabled: open, queryFn: async () => (await supabase.from("site_pages").select("content_html").eq("slug", "school-rules").maybeSingle()).data });
  const save = async () => {
    const { error } = await supabase.from("site_pages").update({ content_html: html ?? data?.content_html ?? "", updated_at: new Date().toISOString() }).eq("slug", "school-rules");
    if (error) return toast.error(error.message);
    toast.success("School rules saved"); setOpen(false);
  };
  return (
    <>
      <Button variant="outline" onClick={() => { setHtml(null); setOpen(true); }}><ScrollText className="h-4 w-4" />School rules</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>School rules</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Students see these rules on their profile form.</p>
          {data ? <LazyRichEditor value={html ?? data.content_html} onChange={setHtml} /> : <Loader2 className="h-5 w-5 animate-spin" />}
          <DialogFooter><Button onClick={save}>Save rules</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
