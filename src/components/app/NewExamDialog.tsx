import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEPARTMENTS, type Department } from "@/lib/school";
import { useYears } from "@/lib/queries";
import { useMe } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

export function NewExamDialog({ open, onOpenChange, departments }: { open: boolean; onOpenChange: (o: boolean) => void; departments?: Department[] }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const { data: years } = useYears();
  const [f, setF] = useState({ name: "", department: "" as Department | "", academic_year_id: "", ca_max: "40", exam_max: "60", exam_date: new Date().toISOString().slice(0, 10) });
  const [busy, setBusy] = useState(false);
  const depts = departmentOptions(me).filter((d) => !departments || departments.includes(d.value));
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ca = Number(f.ca_max), ex = Number(f.exam_max);
    if (!f.name.trim() || !f.department || !f.academic_year_id) return toast.error("Fill in all fields");
    if (!(ca >= 0) || !(ex >= 0) || ca + ex !== 100) return toast.error("CA and Exam maximums must add up to 100");
    setBusy(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("exams").insert({ name: f.name.trim(), department: f.department, academic_year_id: f.academic_year_id, ca_max: ca, exam_max: ex, exam_date: f.exam_date, created_by: u.user?.id });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Exam created — marks are now pending");
    qc.invalidateQueries({ queryKey: ["exams"] }); qc.invalidateQueries({ queryKey: ["teacher-exams"] });
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent><DialogHeader><DialogTitle>New examination</DialogTitle></DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div><Label>Name</Label><Input placeholder="e.g. First Term Examination 2025" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Department</Label><Select value={f.department} onValueChange={(v) => setF({ ...f, department: v as Department })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{depts.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select></div>
            <div><Label>Academic year / class</Label><Select value={f.academic_year_id} onValueChange={(v) => setF({ ...f, academic_year_id: v })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label>CA max</Label><Input type="number" value={f.ca_max} onChange={(e) => setF({ ...f, ca_max: e.target.value })} /></div>
            <div><Label>Exam max</Label><Input type="number" value={f.exam_max} onChange={(e) => setF({ ...f, exam_max: e.target.value })} /></div>
            <div><Label>Exam date</Label><Input type="date" value={f.exam_date} onChange={(e) => setF({ ...f, exam_date: e.target.value })} /></div>
          </div>
          <DialogFooter><Button disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Create exam</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

