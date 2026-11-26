import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { z } from "zod";
import { Plus, Loader2, Copy } from "lucide-react";
import { toast } from "sonner";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, errMsg } from "@/components/app/bits";
import { StudentList } from "@/components/app/StudentList";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEPARTMENTS, regPrefix, STUDENT_INITIAL_PASSWORD, type Department } from "@/lib/school";
import { createStudent } from "@/lib/admin.functions";
import { useYears } from "@/lib/queries";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/students/")({
  validateSearch: z.object({ dept: z.enum(["islamiyya", "tahfiz", "extra"]).optional() }),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="students"><Students /></RoleGate>,
});

function Students() {
  const { dept } = Route.useSearch();
  const nav = Route.useNavigate();
  const { data: me } = useMe();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <PageHeader title="Students" subtitle="Ordered by registration number"
        actions={canDo(me, "students", "add") && <Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add student</Button>} />
      <StudentList status="active" dept={dept} onDept={(d) => nav({ search: { dept: d as Department | undefined } })} />
      <AddStudent open={open} onOpenChange={setOpen} />
    </div>
  );
}

function AddStudent({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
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
                <SelectContent>{DEPARTMENTS.map((d) => <SelectItem key={d.value} value={d.value}>{d.studentCode} — {d.label}</SelectItem>)}</SelectContent></Select></div>
              <div><Label>Academic year</Label><Select value={f.academic_year_id} onValueChange={(v) => setF({ ...f, academic_year_id: v })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select></div>
            </div>
            {years?.length === 0 && <p className="text-xs text-destructive">Create an academic year first on the Academic Years page.</p>}
            <div><Label>Phone (optional)</Label><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></div>
            <div className="rounded border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">Registration number: <span className="font-mono text-foreground">{f.department && year ? `${regPrefix(f.department)}${year.code}####` : "generated on save"}</span></div>
            <DialogFooter><Button type="submit" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Register</Button></DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
