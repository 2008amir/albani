import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Loading, TableWrap } from "@/components/app/bits";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDate, studentName, SCHOOL_NAME, SCHOOL_NAME_AR } from "@/lib/school";

export function StudentResultSheet({ examId, student }: { examId: string; student: any }) {
  const { data, isLoading } = useQuery({
    queryKey: ["my-result", examId, student.id],
    queryFn: async () => {
      const [r, items] = await Promise.all([
        supabase.from("results").select("*, academic_years(name), exams(name, exam_date, published_at, ca_max, exam_max, academic_year_id, academic_years(name))").eq("exam_id", examId).eq("student_id", student.id).maybeSingle(),
        supabase.from("result_items").select("*, subjects(name)").eq("exam_id", examId).eq("student_id", student.id),
      ]);
      let countQuery = supabase.from("results").select("id", { count: "exact", head: true }).eq("exam_id", examId);
      if (r.data?.class_year_id) countQuery = countQuery.eq("class_year_id", r.data.class_year_id);
      const { count } = await countQuery;
      return { r: r.data as any, items: (items.data ?? []).sort((a: any, b: any) => (a.subjects?.name ?? "").localeCompare(b.subjects?.name ?? "")), count };
    },
  });
  if (isLoading) return <Loading />;
  if (!data?.r) return <p className="text-sm text-muted-foreground">This result is not available.</p>;
  const { r, items } = data;
  return (
    <div className="card-surface p-6">
      <div className="mb-5 border-b border-border pb-4 text-center">
        <p className="font-serif text-xl font-semibold">{SCHOOL_NAME}</p>
        <p dir="rtl" lang="ar" className="font-arabic text-lg">{SCHOOL_NAME_AR}</p>
        <p className="mt-2 text-sm font-semibold uppercase tracking-widest text-primary">Statement of result</p>
      </div>
      <div className="mb-4 grid gap-2 text-sm sm:grid-cols-2">
        <p><span className="text-muted-foreground">Student:</span> <strong>{studentName(student)}</strong></p>
        <p><span className="text-muted-foreground">Reg. number:</span> <strong className="font-mono">{student.reg_no}</strong></p>
        <p><span className="text-muted-foreground">Department:</span> {deptLabel(student.department)}</p>
        <p><span className="text-muted-foreground">Academic year:</span> {r.academic_years?.name ?? r.exams?.academic_years?.name}</p>
        <p><span className="text-muted-foreground">Examination:</span> {r.exams?.name}</p>
        <p><span className="text-muted-foreground">Published:</span> {fmtDate(r.published_at)}</p>
      </div>
      <TableWrap><Table><TableHeader><TableRow><TableHead>Subject</TableHead><TableHead>CA ({Number(r.exams?.ca_max)})</TableHead><TableHead>Exam ({Number(r.exams?.exam_max)})</TableHead><TableHead>Total</TableHead><TableHead>Grade</TableHead><TableHead>Position</TableHead></TableRow></TableHeader>
        <TableBody>{items.map((i: any) => <TableRow key={i.id}><TableCell className="font-medium">{i.subjects?.name}</TableCell><TableCell>{Number(i.ca)}</TableCell><TableCell>{Number(i.exam)}</TableCell><TableCell className="font-semibold">{Number(i.total)}</TableCell><TableCell>{i.grade}</TableCell><TableCell>{i.subject_position}</TableCell></TableRow>)}</TableBody></Table></TableWrap>
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded border border-border p-3"><p className="text-xs text-muted-foreground">Total score</p><p className="font-serif text-2xl font-semibold">{Number(r.total)}</p></div>
        <div className="rounded border border-border p-3"><p className="text-xs text-muted-foreground">Average</p><p className="font-serif text-2xl font-semibold">{Number(r.average)}</p></div>
        <div className="rounded border border-border p-3"><p className="text-xs text-muted-foreground">Overall position</p><p className="font-serif text-2xl font-semibold">{r.position}<span className="text-sm text-muted-foreground"> / {data.count}</span></p></div>
      </div>
    </div>
  );
}

export function useMyResults(studentId: string) {
  return useQuery({
    queryKey: ["my-results", studentId],
    queryFn: async () => (await supabase.from("results").select("*, academic_years(name), exams(name, exam_date, academic_years(name))").eq("student_id", studentId).order("published_at", { ascending: false })).data ?? [],
  });
}
