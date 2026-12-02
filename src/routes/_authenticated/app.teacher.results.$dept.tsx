import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { ClipboardPen, CheckCircle2, Save, Send, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, TableWrap, StatusBadge, Confirm, FilterToolbar, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, gradeFor, studentName, type Department } from "@/lib/school";
import { useMe } from "@/lib/me";
import { markNumbers, updateMarkEntry, type MarkEntry } from "@/lib/result-entry";

export const Route = createFileRoute("/_authenticated/app/teacher/results/$dept")({
  staticData: { sitemap: false },
  head: () => portalHead("Teacher result entry", "Enter and submit assigned student examination marks at Albani Katsina."),
  validateSearch: z.object({ exam: z.string().optional() }),
  component: () => <RoleGate roles={["teacher"]}><DeptGuard /></RoleGate>,
});

function DeptGuard() {
  const { dept } = Route.useParams();
  const { data: me } = useMe();
  if (!me?.teacher?.departments.includes(dept as Department)) return <div className="card-surface mx-auto mt-10 max-w-md p-8 text-center"><h2 className="text-xl font-semibold">No access</h2><p className="mt-2 text-sm text-muted-foreground">You are not assigned to this department.</p></div>;
  return <ResultsEntry dept={dept as Department} />;
}

type Entry = MarkEntry;

function ResultsEntry({ dept }: { dept: Department }) {
  const { exam: examParam } = Route.useSearch();
  const nav = Route.useNavigate();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const tid = me?.teacher?.id;
  const [filters, setFilters] = useState({ q: "", subject: "all" });
  const [edits, setEdits] = useState<Record<string, Entry>>({});
  const [busy, setBusy] = useState<null | "draft" | "submitted">(null);

  const { data: exams } = useQuery({
    queryKey: ["teacher-exams", dept],
    queryFn: async () => (await supabase.from("exams").select("*, academic_years(name)").eq("department", dept).order("created_at", { ascending: false })).data ?? [],
  });
  const exam = exams?.find((e) => e.id === examParam);
  useEffect(() => { setEdits({}); }, [exam?.id]);

  const { data, isLoading } = useQuery({
    enabled: !!exam && !!tid,
    queryKey: ["teacher-entry", exam?.id, tid],
    queryFn: async () => {
      if (!exam || !tid) return { subjects: [], students: [], items: new Map() };
      const [asg, students, items] = await Promise.all([
        supabase.from("teacher_assignments").select("subject_id, subjects(id, name, department)").eq("teacher_id", tid).eq("academic_year_id", exam.academic_year_id),
        supabase.from("students").select("id, reg_no, first_name, second_name, other_name").eq("department", dept).eq("academic_year_id", exam.academic_year_id).eq("status", "active").order("reg_no"),
        supabase.from("result_items").select("*").eq("exam_id", exam.id),
      ]);
      const subjects = (asg.data ?? []).map((a: any) => a.subjects).filter((s: any) => s?.department === dept);
      return { subjects, students: students.data ?? [], items: new Map((items.data ?? []).map((i) => [`${i.student_id}:${i.subject_id}`, i])) };
    },
  });

  const rows = useMemo(() => {
    if (!data) return [];
    const out: { key: string; st: any; sub: any; item: any }[] = [];
    for (const st of data.students) for (const sub of data.subjects) {
      if (filters.subject !== "all" && sub.id !== filters.subject) continue;
      const t = filters.q.trim().toLowerCase();
      if (t && !st.reg_no.toLowerCase().includes(t) && !studentName(st).toLowerCase().includes(t)) continue;
      out.push({ key: `${st.id}:${sub.id}`, st, sub, item: data.items.get(`${st.id}:${sub.id}`) });
    }
    return out;
  }, [data, filters]);

  const value = (r: (typeof rows)[number]): Entry => edits[r.key] ?? { ca: r.item?.ca != null ? String(Number(r.item.ca)) : "", exam: r.item?.exam != null ? String(Number(r.item.exam)) : "" };
  const locked = (r: (typeof rows)[number]) => exam?.status === "published" || r.item?.status === "approved";

  const save = async (status: "draft" | "submitted") => {
    if (!exam) return;
    const targets = rows.filter((r) => !locked(r) && (edits[r.key] || (status === "submitted" && r.item && r.item.status !== "submitted")));
    const payload = [];
    for (const r of targets) {
      const v = value(r);
      const { ca, exam: ex } = markNumbers(v);
      if ((ca !== null && (isNaN(ca) || ca < 0 || ca > Number(exam.ca_max))) || (ex !== null && (isNaN(ex) || ex < 0 || ex > Number(exam.exam_max))))
        return toast.error(`${r.st.reg_no} ${r.sub.name}: CA must be 0–${exam.ca_max} and Exam 0–${exam.exam_max}`);
      if (status === "submitted" && (ca === null || ex === null)) continue;
      if (ca === null && ex === null) continue;
      payload.push({ exam_id: exam.id, student_id: r.st.id, subject_id: r.sub.id, ca, exam: ex, status });
    }
    if (!payload.length) return toast.error(status === "submitted" ? "No complete entries (CA and Exam) to submit" : "No changes to save");
    setBusy(status);
    const { error } = await supabase.from("result_items").upsert(payload, { onConflict: "exam_id,student_id,subject_id" });
    setBusy(null);
    if (error) return toast.error(error.message);
    toast.success(status === "submitted" ? `${payload.length} entries submitted for review` : `${payload.length} entries saved as draft`);
    setEdits({}); qc.invalidateQueries({ queryKey: ["teacher-entry", exam.id] }); qc.invalidateQueries({ queryKey: ["teacher-dash"] });
  };

  return (
    <div>
      <PageHeader title={`${deptLabel(dept)} results`} subtitle={exam ? `${exam.name} · ${(exam as any).academic_years?.name} · CA max ${exam.ca_max}, Exam max ${exam.exam_max}` : "No examination yet"}
        actions={<>
          <Select value={exam?.id ?? ""} onValueChange={(v) => nav({ search: { exam: v } })}><SelectTrigger className="w-64"><SelectValue placeholder="Select exam" /></SelectTrigger>
            <SelectContent>{(exams ?? []).map((e: any) => <SelectItem key={e.id} value={e.id}>{e.name} — {e.academic_years?.name} {e.status === "published" ? "(published)" : ""}</SelectItem>)}</SelectContent></Select>
        </>} />
      {!exam ? <ExamPicker exams={exams ?? []} onPick={(id) => nav({ search: { exam: id } })} /> : isLoading || !data ? <Loading /> : !data.subjects.length ? <EmptyState title="No subjects assigned" body="You have no subjects assigned for this exam's academic year." /> : (
        <>
          <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Filter by name or reg. number" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} /></div>}>
            <Select value={filters.subject} onValueChange={(v) => setFilters({ ...filters, subject: v })}><SelectTrigger className="sm:w-56"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All my subjects</SelectItem>{data.subjects.map((s: any) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
            {exam.status === "open" && <>
              <Button variant="outline" disabled={!!busy} onClick={() => save("draft")}>{busy === "draft" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Save draft</Button>
              <Confirm title="Submit results?" body="Complete entries (CA and Exam) are sent to the administration for review." confirmLabel="Submit" onConfirm={() => save("submitted")}
                trigger={<Button disabled={!!busy}>{busy === "submitted" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Upload / submit</Button>} />
            </>}
          </FilterToolbar>
          {!data.students.length ? <EmptyState title="No active students in this class" /> : (
            <TableWrap><Table><TableHeader><TableRow><TableHead>Class</TableHead><TableHead>Reg. number</TableHead><TableHead>Student</TableHead><TableHead>Subject</TableHead><TableHead className="w-24">CA</TableHead><TableHead className="w-24">Exam</TableHead><TableHead>Total</TableHead><TableHead>Grade</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{rows.map((r) => {
                const v = value(r); const total = (Number(v.ca) || 0) + (Number(v.exam) || 0); const has = v.ca !== "" || v.exam !== "";
                const dis = locked(r);
                return (
                  <TableRow key={r.key}>
                    <TableCell className="text-xs">{(exam as any).academic_years?.name}</TableCell><TableCell className="font-mono text-xs">{r.st.reg_no}</TableCell><TableCell className="whitespace-nowrap">{studentName(r.st)}</TableCell><TableCell>{r.sub.name}</TableCell>
                    <TableCell><Input aria-label="CA" inputMode="decimal" disabled={dis} className="h-8 min-w-20 text-foreground" value={v.ca} onChange={(e) => { const next = e.currentTarget.value; setEdits((current) => updateMarkEntry(current, r.key, v, "ca", next)); }} /></TableCell>
                    <TableCell><Input aria-label="Exam" inputMode="decimal" disabled={dis} className="h-8 min-w-20 text-foreground" value={v.exam} onChange={(e) => { const next = e.currentTarget.value; setEdits((current) => updateMarkEntry(current, r.key, v, "exam", next)); }} /></TableCell>
                    <TableCell className="font-semibold">{has ? total : "—"}</TableCell><TableCell>{has ? gradeFor(total) : "—"}</TableCell>
                    <TableCell><StatusBadge status={edits[r.key] ? "draft" : r.item?.status ?? "not_started"} /></TableCell>
                  </TableRow>
                );
              })}</TableBody></Table></TableWrap>
          )}
        </>
      )}
    </div>
  );
}

function ExamPicker({ exams, onPick }: { exams: any[]; onPick: (id: string) => void }) {
  if (!exams.length) return <EmptyState title="No examinations yet" body="When the school starts recording an exam, it will appear here." />;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {exams.map((e) => {
        const open = e.status === "open";
        return (
          <button key={e.id} type="button" onClick={() => onPick(e.id)} className="card-surface group p-5 text-left transition hover:-translate-y-0.5 hover:border-primary/50">
            <div className="flex items-center justify-between gap-2">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${open ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                {open ? <ClipboardPen className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}{open ? "Recording started" : "Published"}
              </span>
            </div>
            <p className="mt-3 font-serif text-lg font-semibold">{e.name}</p>
            <p className="text-sm text-muted-foreground">{e.academic_years?.name}</p>
            <p className="mt-3 text-sm font-medium text-primary">{open ? "Tap to upload your marks →" : "View marks →"}</p>
          </button>
        );
      })}
    </div>
  );
}
