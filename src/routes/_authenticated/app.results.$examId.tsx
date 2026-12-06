import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Printer, Trash2, GraduationCap, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, TableWrap, StatusBadge, Confirm, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDate, studentName, SCHOOL_NAME, SCHOOL_NAME_AR } from "@/lib/school";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/results/$examId")({
  staticData: { sitemap: false },
  head: () => portalHead("Examination review", "Review class-by-class teacher submissions and results at Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="results"><ExamDetail /></RoleGate>,
});

function ExamDetail() {
  const { examId } = Route.useParams();
  const qc = useQueryClient();
  const nav = Route.useNavigate();
  const [classId, setClassId] = useState("");
  const { data: me } = useMe();
  const { data, isLoading, error } = useQuery({
    queryKey: ["exam-detail", examId],
    queryFn: async () => {
      const { data: exam, error } = await supabase.from("exams").select("*, academic_years(name)").eq("id", examId).single();
      if (error) throw error;
      const [students, subjects, items, results, comp, progress, years] = await Promise.all([
        supabase.from("students").select("id, reg_no, first_name, second_name, other_name, status, academic_year_id").eq("department", exam.department).in("academic_year_id", exam.class_year_ids).order("reg_no"),
        supabase.from("subjects").select("id, name, academic_year_id").eq("department", exam.department),
        supabase.from("result_items").select("*").eq("exam_id", examId),
        supabase.from("results").select("*").eq("exam_id", examId),
        supabase.rpc("exam_completeness", { _exam: examId }),
        supabase.rpc("exam_teacher_progress", { _exam: examId }),
        supabase.from("academic_years").select("id, name").in("id", exam.class_year_ids).order("sort_order"),
      ]);
      for (const response of [students, subjects, items, results, comp, progress, years]) if (response.error) throw response.error;
      return {
        progress: progress.data ?? [], years: years.data ?? [],
        exam: exam as any, students: students.data ?? [],
        subjects: subjects.data ?? [],
        items: items.data ?? [], results: results.data ?? [], comp: comp.data?.[0],
      };
    },
  });
  const [amend, setAmend] = useState<any>(null);
  const itemMap = useMemo(() => new Map((data?.items ?? []).map((i) => [`${i.student_id}:${i.subject_id}`, i])), [data]);
  const resMap = useMemo(() => new Map((data?.results ?? []).map((r) => [r.student_id, r])), [data]);
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorState error={error} />;
  const { exam } = data;
  const students = data.students.filter((s) => s.academic_year_id === classId);
  const subjects = data.subjects.filter((s) => !s.academic_year_id || s.academic_year_id === classId);
  const published = exam.status === "published";
  const shown = published ? students.filter((s) => resMap.has(s.id)) : students.filter((s) => s.status === "active");
  const sorted = published ? [...shown].sort((a, b) => ((resMap.get(a.id)?.position ?? 0) - (resMap.get(b.id)?.position ?? 0))) : shown;

  const setStatus = async (item: any, status: "approved" | "returned") => {
    const { error } = status === "returned"
      ? await supabase.rpc("return_exam_sheet", { _exam: examId, _year: classId, _subject: item.subject_id, _teacher: item.teacher_id })
      : await supabase.from("result_items").update({ status }).eq("id", item.id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries();
  };
  const saveAmend = async () => {
    const ca = Number(amend.ca), ex = Number(amend.exam);
    if (isNaN(ca) || isNaN(ex) || ca < 0 || ex < 0 || ca > Number(exam.ca_max) || ex > Number(exam.exam_max)) return toast.error(`CA must be 0–${exam.ca_max}, Exam 0–${exam.exam_max}`);
    const { error } = await supabase.rpc("amend_result_item", { _item: amend.id, _ca: ca, _exam: ex, _reason: amend.reason ?? "" });
    if (error) return toast.error(error.message);
    toast.success("Amendment recorded"); setAmend(null);
    qc.invalidateQueries();
  };

  return (
    <div>
      <div className="print:hidden"><Link to="/app/results" className="text-sm text-primary">← Results</Link></div>
      <div className="hidden print:block mb-6 text-center">
        <p className="font-serif text-2xl font-semibold">{SCHOOL_NAME}</p>
        <p dir="rtl" lang="ar" className="font-arabic text-xl">{SCHOOL_NAME_AR}</p>
        <p className="mt-2">{exam.name} — {deptLabel(exam.department)} — {data.years.find((y) => y.id === classId)?.name ?? "All classes"}</p>
      </div>
      <PageHeader title={exam.name} subtitle={`${deptLabel(exam.department)} · ${data.years.find((y) => y.id === classId)?.name ?? "All classes"} · CA ${exam.ca_max} / Exam ${exam.exam_max} · ${fmtDate(exam.exam_date)}`}
        actions={<><StatusBadge status={exam.status} />{data.comp && <span className="self-center text-sm text-muted-foreground">{data.comp.submitted}/{data.comp.required} submitted</span>}<Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" />Print</Button>{!published && canDo(me, "results", "delete") && <Confirm title="Delete this unpublished exam?" body="All draft and submitted marks for this exam will also be deleted. This cannot be undone." destructive confirmLabel="Delete exam" onConfirm={async () => { const { error } = await supabase.rpc("delete_unpublished_exam", { _exam: examId }); if (error) return toast.error(error.message); toast.success("Exam deleted"); await qc.invalidateQueries(); await nav({ to: "/app/results" }); }} trigger={<Button variant="destructive"><Trash2 className="h-4 w-4" />Delete exam</Button>} />}</>} />
      {!classId ? <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{data.years.map((year) => {
        const progress = data.progress.filter((p) => p.year_id === year.id);
        const required = progress.reduce((n, p) => n + Number(p.required), 0);
        const submitted = progress.reduce((n, p) => n + Number(p.submitted), 0);
        return <Button key={year.id} variant="outline" className="h-auto min-h-28 items-start justify-start gap-3 whitespace-normal p-5 text-left" onClick={() => setClassId(year.id)}><GraduationCap className="h-6 w-6 shrink-0 text-primary" /><span><span className="block text-lg font-semibold">{year.name}</span><span className="block text-sm text-muted-foreground">{submitted}/{required} marks submitted</span></span></Button>;
      })}</div> : <>
      <Button variant="ghost" className="mb-4" onClick={() => setClassId("")}><ArrowLeft className="h-4 w-4" />All classes</Button>
      <h2 className="mb-3 font-semibold">Teachers and subject submissions</h2>
      <TableWrap><Table><TableHeader><TableRow><TableHead>Teacher</TableHead><TableHead>Subject</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>{data.progress.filter((p) => p.year_id === classId).map((p, i) => <TableRow key={`${p.teacher_id}:${p.subject_name}:${i}`}><TableCell>{p.teacher_name}</TableCell><TableCell>{p.subject_name ?? "No subject configured"}</TableCell><TableCell>{p.submitted}/{p.required}</TableCell><TableCell><StatusBadge status={p.teacher_id && p.submitted === p.required && Number(p.required) > 0 ? "submitted" : "not_started"} /></TableCell></TableRow>)}</TableBody></Table></TableWrap>
      <h2 className="mb-3 mt-6 font-semibold">Student marks</h2>
      {!subjects.length ? <p className="text-sm text-muted-foreground">No subjects configured for this department.</p> : (
        <TableWrap>
          <Table>
            <TableHeader><TableRow>
              {published && <TableHead>Pos.</TableHead>}<TableHead>Reg. number</TableHead><TableHead>Student</TableHead>
              {subjects.map((s) => <TableHead key={s.id} className="min-w-28">{s.name}</TableHead>)}
              {published && <><TableHead>Total</TableHead><TableHead>Avg</TableHead></>}
            </TableRow></TableHeader>
            <TableBody>
              {sorted.map((st) => {
                const r = resMap.get(st.id);
                return (
                  <TableRow key={st.id}>
                    {published && <TableCell className="font-semibold">{r?.position}</TableCell>}
                    <TableCell className="font-mono text-xs">{st.reg_no}</TableCell><TableCell className="whitespace-nowrap">{studentName(st)}</TableCell>
                    {subjects.map((sub) => {
                      const it = itemMap.get(`${st.id}:${sub.id}`);
                      if (!it) return <TableCell key={sub.id}><StatusBadge status="not_started" /></TableCell>;
                      return (
                        <TableCell key={sub.id} className="align-top">
                          <div className="text-sm"><span className="font-semibold">{Number(it.total)}</span> <span className="text-muted-foreground">({Number(it.ca ?? 0)}+{Number(it.exam ?? 0)}) {it.grade}</span></div>
                          <div className="mt-1 flex flex-wrap items-center gap-1 print:hidden">
                            <StatusBadge status={it.status} />
                            {!published && it.status === "submitted" && canDo(me, "results", "edit") && <>
                              <Button size="sm" variant="ghost" onClick={() => setStatus(it, "approved")}>Approve</Button>
                              <Button size="sm" variant="ghost" onClick={() => setStatus(it, "returned")}>Return sheet</Button></>}
                            {published && canDo(me, "results", "edit") && <Button size="sm" variant="ghost" onClick={() => setAmend({ ...it, reason: "" })}>Amend</Button>}
                          </div>
                        </TableCell>
                      );
                    })}
                    {published && <><TableCell className="font-semibold">{Number(r?.total)}</TableCell><TableCell>{Number(r?.average)}</TableCell></>}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableWrap>
      )}
      </>}
      <Dialog open={!!amend} onOpenChange={(o) => !o && setAmend(null)}>
        <DialogContent><DialogHeader><DialogTitle>Amend published mark</DialogTitle></DialogHeader>
          {amend && <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3"><div><Label>CA (max {exam.ca_max})</Label><Input type="number" value={amend.ca ?? ""} onChange={(e) => setAmend({ ...amend, ca: e.target.value })} /></div>
              <div><Label>Exam (max {exam.exam_max})</Label><Input type="number" value={amend.exam ?? ""} onChange={(e) => setAmend({ ...amend, exam: e.target.value })} /></div></div>
            <div><Label>Reason for correction</Label><Input value={amend.reason} onChange={(e) => setAmend({ ...amend, reason: e.target.value })} /></div>
            <p className="text-xs text-muted-foreground">The original and new values are stored in the amendment history and audit log.</p>
          </div>}
          <DialogFooter><Button onClick={saveAmend}>Save amendment</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
