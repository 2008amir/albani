import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { Printer } from "lucide-react";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, TableWrap, portalHead } from "@/components/app/bits";
import { StudentResultSheet, useMyResults } from "@/components/app/StudentResult";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { fmtDate } from "@/lib/school";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/student/results")({
  staticData: { sitemap: false },
  head: () => portalHead("Student results", "Your published class examination results at Albani Katsina."),
  validateSearch: z.object({ exam: z.string().optional(), all: z.boolean().optional() }),
  component: () => <RoleGate roles={["student"]}><MyResults /></RoleGate>,
});

function MyResults() {
  const { data: me } = useMe();
  const s = me!.student;
  const { exam, all } = Route.useSearch();
  const nav = Route.useNavigate();
  const { data, isLoading } = useMyResults(s.id);
  if (isLoading) return <Loading />;
  if (!data?.length) return <><PageHeader title="Results" /><EmptyState title="No published results yet" body="Your results appear here once the school publishes them." /></>;
  const current = exam ?? data[0].exam_id;
  return (
    <div>
      <PageHeader title="Results" actions={<>
        <Button variant="outline" onClick={() => nav({ search: { all: !all, exam: undefined } })}>{all ? "Latest result" : "See all results"}</Button>
        {!all && <Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" />Print</Button>}</>} />
      {all ? (
        <TableWrap><Table><TableHeader><TableRow><TableHead>Examination</TableHead><TableHead>Academic year</TableHead><TableHead>Exam date</TableHead><TableHead>Total</TableHead><TableHead>Position</TableHead></TableRow></TableHeader>
          <TableBody>{data.map((r: any) => <TableRow key={r.id} className="cursor-pointer" onClick={() => nav({ search: { exam: r.exam_id, all: undefined } })}><TableCell className="font-medium text-primary">{r.exams?.name}</TableCell><TableCell>{r.academic_years?.name ?? r.exams?.academic_years?.name}</TableCell><TableCell>{fmtDate(r.exams?.exam_date)}</TableCell><TableCell>{Number(r.total)}</TableCell><TableCell>{r.position}</TableCell></TableRow>)}</TableBody></Table></TableWrap>
      ) : <StudentResultSheet examId={current} student={s} />}
    </div>
  );
}
