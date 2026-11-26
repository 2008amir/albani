import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, TableWrap, StatusBadge } from "@/components/app/bits";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, DEPARTMENTS } from "@/lib/school";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/teacher/")({
  component: () => <RoleGate roles={["teacher"]}><TeacherHome /></RoleGate>,
});

function TeacherHome() {
  const { data: me } = useMe();
  const t = me!.teacher!;
  const { data, isLoading } = useQuery({
    queryKey: ["teacher-dash", t.id],
    queryFn: async () => {
      const { data: asg } = await supabase.from("teacher_assignments").select("subject_id, academic_year_id, subjects(name, department), academic_years(name)").eq("teacher_id", t.id);
      const { data: students } = await supabase.from("students").select("id, department, academic_year_id").eq("status", "active");
      const { data: exams } = await supabase.from("exams").select("id, name, department, academic_year_id, status, academic_years(name)").in("department", t.departments.length ? t.departments : ["islamiyya"]).eq("status", "open");
      const { data: items } = await supabase.from("result_items").select("exam_id, student_id, subject_id, status").eq("teacher_id", t.id);
      const a = (asg ?? []) as any[];
      const st = (students ?? []).filter((s) => a.some((x) => x.academic_year_id === s.academic_year_id && x.subjects?.department === s.department));
      const perClass = new Map<string, { name: string; dept: string; count: number }>();
      for (const s of st) { const k = `${s.department}:${s.academic_year_id}`; const y = a.find((x) => x.academic_year_id === s.academic_year_id); const cur = perClass.get(k) ?? { name: y?.academic_years?.name, dept: s.department, count: 0 }; cur.count++; perClass.set(k, cur); }
      const pending = (exams ?? []).map((e: any) => {
        const subs = a.filter((x) => x.academic_year_id === e.academic_year_id && x.subjects?.department === e.department);
        const studs = st.filter((s) => s.academic_year_id === e.academic_year_id && s.department === e.department);
        const required = subs.length * studs.length;
        const done = (items ?? []).filter((i) => i.exam_id === e.id && (i.status === "submitted" || i.status === "approved")).length;
        const returned = (items ?? []).filter((i) => i.exam_id === e.id && i.status === "returned").length;
        return { ...e, required, done, returned };
      }).filter((e) => e.required > 0);
      return { subjects: a.length, students: st.length, perClass: [...perClass.values()], pending };
    },
  });
  return (
    <div>
      <PageHeader title={`Welcome, ${t.full_name}`} subtitle={t.departments.map((d) => `${DEPARTMENTS.find((x) => x.value === d)?.teacherCode} ${deptLabel(d)}`).join(" · ")} />
      {isLoading || !data ? <Loading /> : <>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[["Departments", t.departments.length], ["Assigned subjects", data.subjects], ["Assigned students", data.students], ["Exams awaiting your marks", data.pending.filter((p) => p.done < p.required).length]].map(([k, v]) => (
            <div key={k as string} className="card-surface p-5"><p className="font-serif text-3xl font-semibold">{v}</p><p className="mt-1 text-sm text-muted-foreground">{k}</p></div>))}
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div><h2 className="mb-3 font-semibold">Students per class</h2>
            <TableWrap><Table><TableHeader><TableRow><TableHead>Class</TableHead><TableHead>Department</TableHead><TableHead>Students</TableHead></TableRow></TableHeader>
              <TableBody>{!data.perClass.length ? <TableRow><TableCell colSpan={3} className="text-center text-muted-foreground">No subject assignments yet — ask the administrator.</TableCell></TableRow> : data.perClass.map((c, i) => <TableRow key={i}><TableCell>{c.name}</TableCell><TableCell>{deptLabel(c.dept)}</TableCell><TableCell>{c.count}</TableCell></TableRow>)}</TableBody></Table></TableWrap></div>
          <div><h2 className="mb-3 font-semibold">Examination status</h2>
            <TableWrap><Table><TableHeader><TableRow><TableHead>Exam</TableHead><TableHead>Class</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{!data.pending.length ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No open examinations</TableCell></TableRow> : data.pending.map((e) => (
                <TableRow key={e.id}><TableCell><Link to="/app/teacher/results/$dept" params={{ dept: e.department }} search={{ exam: e.id }} className="text-primary">{e.name}</Link></TableCell><TableCell>{e.academic_years?.name}</TableCell><TableCell>{e.done}/{e.required}</TableCell>
                  <TableCell><StatusBadge status={e.returned ? "returned" : e.done === 0 ? "not_started" : e.done < e.required ? "draft" : "submitted"} /></TableCell></TableRow>))}</TableBody></Table></TableWrap></div>
        </div>
      </>}
    </div>
  );
}
