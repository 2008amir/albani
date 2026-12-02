import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { teacherClassQuery } from "@/lib/teacher-class-query";
import { deptLabel, studentName, type Department } from "@/lib/school";
import { PageHeader, StatusBadge, TableWrap, EmptyState, ErrorState, portalHead } from "@/components/app/bits";
import { buttonVariants } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/app/teacher/classes/$dept/$year")({
  staticData: { sitemap: false },
  head: () => portalHead("Class students", "Student roster and account statuses for your assigned class at Albani Katsina."),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(teacherClassQuery(params.dept, params.year)),
  errorComponent: ({ error }) => <ErrorState error={error} />,
  notFoundComponent: () => <EmptyState title="Class not found" />,
  component: ClassStudents,
});

function ClassStudents() {
  const { dept, year } = Route.useParams();
  const { data } = useSuspenseQuery(teacherClassQuery(dept, year));
  return <div>
    <PageHeader title={data.name} subtitle={`${deptLabel(dept as Department)} · ${data.students.length} students`}
      actions={<Link to="/app/teacher" className={buttonVariants({ variant: "outline" })}><ArrowLeft className="h-4 w-4" />Back to dashboard</Link>} />
    {!data.students.length ? <EmptyState title="No students in this class" /> :
      <TableWrap><Table><TableHeader><TableRow><TableHead>Reg. number</TableHead><TableHead>Student</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
        <TableBody>{data.students.map((student) => <TableRow key={student.id}><TableCell className="font-mono">{student.reg_no}</TableCell><TableCell>{studentName(student)}</TableCell><TableCell><StatusBadge status={student.status} /></TableCell></TableRow>)}</TableBody>
      </Table></TableWrap>}
  </div>;
}