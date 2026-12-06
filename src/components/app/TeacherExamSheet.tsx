import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, Send, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loading, ErrorState, EmptyState, TableWrap, Confirm } from "@/components/app/bits";
import { markNumbers, type MarkEntry } from "@/lib/result-entry";
import { sheetIsComplete } from "@/lib/exam-workflow";
import { studentName, type Department } from "@/lib/school";

type SheetProps = { exam: { id: string; status: string; ca_max: number; exam_max: number; department: Department }; year: string; subject: string; title: string; userId: string; onBack: () => void };

export function TeacherExamSheet(props: SheetProps) {
  const { exam, year, subject } = props;
  const query = useQuery({
    queryKey: ["teacher-sheet", exam.id, year, subject],
    queryFn: async () => {
      const [roster, marks] = await Promise.all([
        supabase.rpc("teacher_class_students", { _department: exam.department, _year: year }),
        supabase.from("result_items").select("student_id, ca, exam, status").eq("exam_id", exam.id).eq("subject_id", subject),
      ]);
      if (roster.error) throw roster.error;
      if (marks.error) throw marks.error;
      const students = (roster.data ?? []).filter((s) => s.status === "active");
      const items = new Map((marks.data ?? []).map((i) => [i.student_id, i]));
      return { students, items };
    },
  });
  if (query.isLoading) return <Loading />;
  if (query.error || !query.data) return <ErrorState error={query.error} />;
  return <SheetEditor key={`${exam.id}:${year}:${subject}`} {...props} data={query.data} />;
}

function SheetEditor({ exam, year, subject, title, userId, onBack, data }: SheetProps & { data: { students: any[]; items: Map<string, any> } }) {
  const qc = useQueryClient();
  const initial = Object.fromEntries(data.students.map((s) => {
    const item = data.items.get(s.id);
    return [s.id, { ca: item?.ca == null ? "" : String(Number(item.ca)), exam: item?.exam == null ? "" : String(Number(item.exam)) }];
  })) as Record<string, MarkEntry>;
  const [entries, setEntries] = useState(initial);
  const [saveState, setSaveState] = useState("Saved");
  const [submitting, setSubmitting] = useState(false);
  const serverLocked = exam.status === "published" || data.students.some((s) => ["submitted", "approved"].includes(data.items.get(s.id)?.status));
  const [submitted, setSubmitted] = useState(false);
  const locked = serverLocked || submitted;
  const latest = useRef(initial);
  const revision = useRef(0);
  const savedRevision = useRef(0);
  const queue = useRef<Promise<void>>(Promise.resolve());
  const freeze = useRef(locked);
  freeze.current = locked || submitting;
  const cacheKey = `school-marks:${userId}:${exam.id}:${year}:${subject}`;

  const persist = (explicit = false) => {
    const version = revision.current;
    const snapshot = latest.current;
    queue.current = queue.current.then(async () => {
      if (freeze.current || version <= savedRevision.current) return;
      setSaveState("Saving…");
      const marks = data.students.map((s) => ({ student_id: s.id, ...markNumbers(snapshot[s.id] ?? { ca: "", exam: "" }) }));
      const invalid = marks.some((m) => (m.ca !== null && (!Number.isFinite(m.ca) || m.ca < 0 || m.ca > Number(exam.ca_max))) || (m.exam !== null && (!Number.isFinite(m.exam) || m.exam < 0 || m.exam > Number(exam.exam_max))));
      if (invalid) { setSaveState("Check score ranges — not saved"); return; }
      const { error } = await supabase.rpc("save_teacher_exam_sheet", { _exam: exam.id, _year: year, _subject: subject, _marks: marks, _submit: false });
      if (error) { setSaveState("Not saved — retry Save draft"); if (explicit) toast.error(error.message); return; }
      savedRevision.current = version;
      if (version === revision.current) { localStorage.removeItem(cacheKey); setSaveState("Saved"); }
      if (explicit) toast.success("Draft saved");
    }).catch(() => { setSaveState("Not saved — retry Save draft"); });
    return queue.current;
  };
  const persistRef = useRef(persist);
  persistRef.current = persist;

  useEffect(() => {
    if (!locked) {
      try {
        const raw = localStorage.getItem(cacheKey);
        const cached: unknown = raw ? JSON.parse(raw) : null;
        if (cached && typeof cached === "object") {
          const recovered = { ...latest.current };
          for (const student of data.students) {
            const value = (cached as Record<string, unknown>)[student.id];
            if (value && typeof value === "object" && "ca" in value && "exam" in value && typeof value.ca === "string" && typeof value.exam === "string") recovered[student.id] = { ca: value.ca, exam: value.exam };
          }
          latest.current = recovered; revision.current++; setEntries(recovered); setSaveState("Saving…");
          void persistRef.current();
        }
      } catch { localStorage.removeItem(cacheKey); }
    } else localStorage.removeItem(cacheKey);
    const retry = () => { void persistRef.current(); };
    window.addEventListener("online", retry);
    return () => { window.removeEventListener("online", retry); void persistRef.current(); };
  }, [cacheKey]);

  useEffect(() => {
    if (locked || revision.current <= savedRevision.current) return;
    const timer = window.setTimeout(() => { void persistRef.current(); }, 700);
    return () => window.clearTimeout(timer);
  }, [entries, locked]);

  const edit = (id: string, field: keyof MarkEntry, value: string) => {
    const next = { ...latest.current, [id]: { ...(latest.current[id] ?? { ca: "", exam: "" }), [field]: value } };
    latest.current = next; revision.current++; setEntries(next); setSaveState("Unsaved");
    try { localStorage.setItem(cacheKey, JSON.stringify(next)); } catch { /* Server autosave remains available. */ }
  };
  const complete = sheetIsComplete(data.students.map((s) => entries[s.id] ?? { ca: "", exam: "" }), Number(exam.ca_max), Number(exam.exam_max));
  const submit = async () => {
    if (!complete) return toast.error("Fill CA and Exam for every student in this class before submitting");
    setSubmitting(true); freeze.current = true;
    await queue.current;
    const marks = data.students.map((s) => ({ student_id: s.id, ...markNumbers(latest.current[s.id] ?? { ca: "", exam: "" }) }));
    const { error } = await supabase.rpc("save_teacher_exam_sheet", { _exam: exam.id, _year: year, _subject: subject, _marks: marks, _submit: true });
    setSubmitting(false);
    if (error) { freeze.current = false; return toast.error(error.message); }
    setSubmitted(true); localStorage.removeItem(cacheKey); setSaveState("Submitted"); toast.success("Class subject results submitted");
    await qc.invalidateQueries();
  };
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <Button variant="ghost" disabled={submitting} onClick={async () => { await persist(true); onBack(); }}><ArrowLeft className="h-4 w-4" />Classes and subjects</Button>
      <h2 className="font-semibold">{title}</h2>
      <span role="status" className="text-sm text-muted-foreground">{locked ? "Submitted / read only" : saveState}</span>
      {!locked && <div className="flex gap-2"><Button variant="outline" disabled={submitting} onClick={() => { void persist(true); }}><Save className="h-4 w-4" />Save draft</Button><Confirm title={`Submit ${title}?`} body="Every student must have both CA and Exam marks. Submitted marks are locked until returned." confirmLabel="Submit" onConfirm={submit} trigger={<Button disabled={!complete || submitting}><Send className="h-4 w-4" />Submit</Button>} /></div>}
    </div>
    {!data.students.length ? <EmptyState title="No active students in this class" /> : <TableWrap><Table><TableHeader><TableRow><TableHead>Reg. number</TableHead><TableHead>Student</TableHead><TableHead>CA / {exam.ca_max}</TableHead><TableHead>Exam / {exam.exam_max}</TableHead><TableHead>Total</TableHead></TableRow></TableHeader><TableBody>{data.students.map((s) => {
      const v = entries[s.id] ?? { ca: "", exam: "" };
      return <TableRow key={s.id}><TableCell className="font-mono text-xs">{s.reg_no}</TableCell><TableCell>{studentName(s)}</TableCell><TableCell><Input aria-label={`CA ${s.reg_no}`} inputMode="decimal" disabled={locked || submitting} value={v.ca} onChange={(e) => edit(s.id, "ca", e.currentTarget.value)} className="h-9 min-w-20" /></TableCell><TableCell><Input aria-label={`Exam ${s.reg_no}`} inputMode="decimal" disabled={locked || submitting} value={v.exam} onChange={(e) => edit(s.id, "exam", e.currentTarget.value)} className="h-9 min-w-20" /></TableCell><TableCell>{v.ca || v.exam ? (Number(v.ca) || 0) + (Number(v.exam) || 0) : "—"}</TableCell></TableRow>;
    })}</TableBody></Table></TableWrap>}
  </div>;
}