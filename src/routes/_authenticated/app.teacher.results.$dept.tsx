import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { BookOpen, ArrowLeft, ClipboardPen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, EmptyState, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { deptLabel, type Department } from "@/lib/school";
import { useMe } from "@/lib/me";
import { examSheets } from "@/lib/exam-workflow";
import { TeacherExamSheet } from "@/components/app/TeacherExamSheet";

export const Route = createFileRoute("/_authenticated/app/teacher/results/$dept")({
  staticData: { sitemap: false },
  head: () => portalHead("Teacher result entry", "Save drafts and submit marks by assigned class and subject at Albani Katsina."),
  validateSearch: z.object({ exam: z.string().optional(), year: z.string().optional(), subject: z.string().optional() }),
  component: () => <RoleGate roles={["teacher"]}><ResultsEntry /></RoleGate>,
});

function ResultsEntry() {
  const { dept } = Route.useParams();
  const search = Route.useSearch();
  const nav = Route.useNavigate();
  const { data: me } = useMe();
  const teacher = me?.teacher;
  const query = useQuery({
    enabled: !!teacher,
    queryKey: ["teacher-exams", dept, teacher?.id],
    queryFn: async () => {
      if (!teacher) return { exams: [], assignments: [] };
      const [exams, assignments] = await Promise.all([
        supabase.from("exams").select("*").eq("department", dept as Department).order("created_at", { ascending: false }),
        supabase.from("teacher_assignments").select("subject_id, academic_year_id, subjects(name, department), academic_years(name)").eq("teacher_id", teacher.id),
      ]);
      if (exams.error) throw exams.error;
      if (assignments.error) throw assignments.error;
      return { exams: exams.data ?? [], assignments: assignments.data ?? [] };
    },
  });
  if (!teacher?.departments.includes(dept as Department)) return <EmptyState title="No access to this department" />;
  if (query.isLoading) return <Loading />;
  if (query.error || !query.data) return <ErrorState error={query.error} />;
  const { exams, assignments } = query.data;
  const exam = exams.find((e) => e.id === search.exam);
  const sheets = exam ? examSheets(assignments, exam) : [];
  const selected = sheets.find((s) => s.year === search.year && s.subject === search.subject);
  return <div className="space-y-5">
    <PageHeader title={`${deptLabel(dept)} results`} subtitle={exam ? exam.name : "Examinations"} actions={exam ? <Button variant="outline" onClick={() => nav({ search: {} })}><ArrowLeft className="h-4 w-4" />Exams</Button> : undefined} />
    {!exam ? (!exams.length ? <EmptyState title="No examinations yet" /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{exams.map((e) => <Button key={e.id} variant="outline" className="h-auto min-h-28 flex-col items-start gap-2 whitespace-normal p-5 text-left" onClick={() => nav({ search: { exam: e.id } })}><span className="flex items-center gap-2 text-xs text-primary"><ClipboardPen className="h-4 w-4" />{e.status === "open" ? "Recording started" : "Published"}</span><span className="font-serif text-lg">{e.name}</span><span className="text-xs text-muted-foreground">{e.class_year_ids.length} classes</span></Button>)}</div>) : selected && me ? <TeacherExamSheet exam={exam} year={selected.year} subject={selected.subject} title={`${selected.className} ${selected.subjectName}`} userId={me.id} onBack={() => nav({ search: { exam: exam.id } })} /> : !sheets.length ? <EmptyState title="No assigned classes and subjects for this exam" /> : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sheets.map((s) => <Button key={`${s.year}:${s.subject}`} variant="outline" className="h-auto min-h-24 justify-start gap-3 whitespace-normal p-5 text-left" onClick={() => nav({ search: { exam: exam.id, year: s.year, subject: s.subject } })}><BookOpen className="h-5 w-5 shrink-0 text-primary" /><span><span className="block font-semibold">{s.className} {s.subjectName}</span></span></Button>)}</div>}
  </div>;
}
