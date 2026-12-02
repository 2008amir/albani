import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Plus, Send, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, EmptyState, TableWrap, StatusBadge, errMsg, FilterToolbar, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DEPARTMENTS, deptLabel, fmtDate, studentName, type Department } from "@/lib/school";
import { useYears } from "@/lib/queries";
import { useMe, canDo } from "@/lib/me";
import { NewExamDialog } from "@/components/app/NewExamDialog";
import { departmentOptions } from "@/lib/department-scope";

export const Route = createFileRoute("/_authenticated/app/results/")({
  staticData: { sitemap: false },
  head: () => portalHead("Results", "Review examinations and published student results at Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="results"><Results /></RoleGate>,
});

function Results() {
  const { data: me } = useMe();
  const { data: years } = useYears();
  const [all, setAll] = useState(false);
  const [f, setF] = useState({ dept: "all", year: "all", reg: "", date: "" });
  const [newOpen, setNewOpen] = useState(false);
  const [pubOpen, setPubOpen] = useState(false);

  const { data: exams, isLoading, error } = useQuery({
    queryKey: ["exams"],
    queryFn: async () => { const { data, error } = await supabase.from("exams").select("*, academic_years(name)").order("created_at", { ascending: false }); if (error) throw error; return data as any[]; },
  });
  const latest = exams?.find((e) => e.status === "published");
  const { data: latestRows } = useQuery({
    enabled: !!latest && !all,
    queryKey: ["results", latest?.id],
    queryFn: async () => (await supabase.from("results").select("*, students(id, reg_no, first_name, second_name, other_name, department)").eq("exam_id", latest!.id).order("position")).data ?? [],
  });
  const filteredExams = useMemo(() => (exams ?? []).filter((e) =>
    (f.dept === "all" || e.department === f.dept) && (f.year === "all" || e.academic_year_id === f.year) && (!f.date || (e.published_at ?? "").startsWith(f.date))), [exams, f]);
  const rows = (latestRows ?? []).filter((r: any) => !f.reg || r.students?.reg_no?.toLowerCase().includes(f.reg.toLowerCase()));

  return (
    <div>
      <PageHeader title="Results" subtitle={all ? "Complete examination history" : latest ? `Latest published: ${latest.name}` : "No published examination yet"}
        actions={<>
          <Button variant="outline" onClick={() => setAll(!all)}>{all ? "Latest result" : "All results"}</Button>
          {canDo(me, "results", "add") && <Button variant="outline" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" />New exam</Button>}
          {canDo(me, "results", "publish") && <Button onClick={() => setPubOpen(true)}><Send className="h-4 w-4" />Publish result</Button>}
        </>} />
      <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Registration number" value={f.reg} onChange={(e) => setF({ ...f, reg: e.target.value })} /></div>}>
        <Select value={f.dept} onValueChange={(v) => setF({ ...f, dept: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{me?.primaryRole === "headmaster" ? "My department" : "All categories"}</SelectItem>{departmentOptions(me).map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select>
        <Select value={f.year} onValueChange={(v) => setF({ ...f, year: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All academic years</SelectItem>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select>
        <Input type="date" aria-label="Publication date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
      </FilterToolbar>
      {isLoading ? <Loading /> : error ? <ErrorState error={error} /> : all || !latest ? (
        !filteredExams.length ? <EmptyState title="No examinations" body="Create an exam to start a result-entry cycle." /> : (
          <TableWrap><Table><TableHeader><TableRow><TableHead>Examination</TableHead><TableHead>Department</TableHead><TableHead>Academic year</TableHead><TableHead>Exam date</TableHead><TableHead>Published</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>{filteredExams.map((e) => (
              <TableRow key={e.id}><TableCell className="font-medium"><Link to="/app/results/$examId" params={{ examId: e.id }} className="hover:text-primary">{e.name}</Link></TableCell>
                <TableCell>{deptLabel(e.department)}</TableCell><TableCell>{e.academic_years?.name}</TableCell><TableCell>{fmtDate(e.exam_date)}</TableCell><TableCell>{fmtDate(e.published_at)}</TableCell><TableCell><StatusBadge status={e.status} /></TableCell></TableRow>))}</TableBody></Table></TableWrap>)
      ) : (
        <>
          <p className="mb-2 text-sm text-muted-foreground">{deptLabel(latest.department)} · {latest.academic_years?.name} · published {fmtDate(latest.published_at)} · <Link to="/app/results/$examId" params={{ examId: latest.id }} className="text-primary">open exam</Link></p>
          <TableWrap><Table><TableHeader><TableRow><TableHead>Position</TableHead><TableHead>Reg. number</TableHead><TableHead>Student</TableHead><TableHead>Department</TableHead><TableHead>Total</TableHead><TableHead>Average</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>{rows.map((r: any) => (
              <TableRow key={r.id}><TableCell className="font-semibold">{r.position}</TableCell><TableCell className="font-mono text-sm"><Link to="/app/students/$id" params={{ id: r.student_id }}>{r.students?.reg_no}</Link></TableCell>
                <TableCell>{r.students && studentName(r.students)}</TableCell><TableCell>{deptLabel(r.students?.department)}</TableCell><TableCell>{Number(r.total)}</TableCell><TableCell>{Number(r.average)}</TableCell><TableCell><StatusBadge status="published" /></TableCell></TableRow>))}</TableBody></Table></TableWrap>
        </>
      )}
      <NewExamDialog open={newOpen} onOpenChange={setNewOpen} />
      <PublishDialog open={pubOpen} onOpenChange={setPubOpen} exams={(exams ?? []).filter((e) => e.status === "open")} />
    </div>
  );
}

function PublishDialog({ open, onOpenChange, exams }: { open: boolean; onOpenChange: (o: boolean) => void; exams: any[] }) {
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { data: years } = useYears();
  const [year, setYear] = useState("");
  const [dept, setDept] = useState("");
  const [examId, setExamId] = useState("");
  const [busy, setBusy] = useState(false);
  const options = exams.filter((e) => (!year || e.academic_year_id === year) && (!dept || e.department === dept));
  const { data: comp, isFetching } = useQuery({
    enabled: !!examId,
    queryKey: ["completeness", examId],
    queryFn: async () => { const { data, error } = await supabase.rpc("exam_completeness", { _exam: examId }); if (error) throw error; return data?.[0]; },
  });
  const publish = async () => {
    setBusy(true);
    const { data, error } = await supabase.rpc("publish_exam", { _exam: examId });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Results published for ${data} students`);
    qc.invalidateQueries({ queryKey: ["exams"] }); qc.invalidateQueries({ queryKey: ["results"] });
    onOpenChange(false); setExamId("");
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent><DialogHeader><DialogTitle>Publish result</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div><Label>1. Academic year</Label><Select value={year} onValueChange={(v) => { setYear(v); setExamId(""); }}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>2. Department</Label><Select value={dept} onValueChange={(v) => { setDept(v); setExamId(""); }}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{departmentOptions(me).map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>3. Examination</Label><Select value={examId} onValueChange={setExamId}><SelectTrigger><SelectValue placeholder={options.length ? "Select" : "No open exams match"} /></SelectTrigger><SelectContent>{options.map((e) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent></Select></div>
          {examId && (isFetching ? <Loading label="Checking submissions…" /> : comp && (
            <div className={`rounded border p-3 text-sm ${comp.missing === 0 && comp.required > 0 ? "border-success/40 bg-success/10" : "border-warning/50 bg-warning/10"}`}>
              <p><strong>{comp.submitted}</strong> of <strong>{comp.required}</strong> required subject marks submitted.</p>
              {comp.required === 0 ? <p className="mt-1">No active students or subjects are configured for this exam.</p> : comp.missing > 0 ? <p className="mt-1">{comp.missing} still missing — publishing is blocked until all are submitted.</p> : <p className="mt-1">Complete. Totals, grades and positions will be calculated on publish.</p>}
            </div>))}
        </div>
        <DialogFooter><Button disabled={!examId || busy || !comp || comp.missing > 0 || comp.required === 0} onClick={publish}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Publish</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
