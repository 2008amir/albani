import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { studentPhotoUrl } from "@/lib/student-qr";
import { getStudentQrDetails } from "@/lib/student-qr.functions";
import { SCHOOL_NAME, SCHOOL_NAME_AR, deptLabel, fmtDate, REG_NO_RE } from "@/lib/school";
import { assetUrl } from "@/lib/asset-url";
import schoolLogo from "@/assets/school-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { portalHead } from "@/components/app/bits";

const detailsQuery = (regNo: string) => queryOptions({
  queryKey: ["student-qr", regNo],
  queryFn: () => getStudentQrDetails({ data: { regNo } }),
  staleTime: 0,
});

export const Route = createFileRoute("/qr/$regno")({
  staticData: { sitemap: false },
  head: () => portalHead("Student identity", "Student identity and enrolment details at Albani Katsina."),
  loader: async ({ params, context }) => {
    if (!REG_NO_RE.test(params.regno.toUpperCase())) throw notFound();
    const student = await context.queryClient.ensureQueryData(detailsQuery(params.regno));
    if (!student) throw notFound();
  },
  component: StudentIdentity,
  notFoundComponent: () => <main className="mx-auto max-w-lg px-6 py-20 text-center"><h1 className="text-2xl">Student not found</h1><p className="mt-3 text-muted-foreground">This registration number is not in the school records.</p><Button asChild className="mt-6"><Link to="/">Back to school website</Link></Button></main>,
});

function StudentIdentity() {
  const { regno } = Route.useParams();
  const { data: student } = useSuspenseQuery(detailsQuery(regno));
  if (!student) return null;
  const status = { active: "Active", graduated: "Graduate", suspended: "Suspension" }[student.status];
  const rows = [
    ["First name", student.first_name], ["Middle name", student.middle_name], ["Other name", student.other_name],
    ["Phone number", student.phone], ["Address", student.address], ["Email address", student.email],
    ["Guardian name", student.guardian_name], ["Guardian phone number", student.guardian_phone],
    ["Guardian address", student.guardian_address], ["Registration number", student.reg_no],
    ["Department", deptLabel(student.department)], ["Class", student.class_name], ["Enrolled date", fmtDate(student.enrolled_at)],
  ];
  return <main className="min-h-screen bg-background">
    <header className="border-b border-border bg-ink px-6 py-6 text-ink-foreground">
      <div className="mx-auto max-w-2xl"><p className="font-serif text-2xl font-semibold">{SCHOOL_NAME}</p><p dir="rtl" lang="ar" className="mt-2 text-left font-arabic text-lg text-gold">{SCHOOL_NAME_AR}</p></div>
    </header>
    <div className="mx-auto max-w-2xl px-6 py-8">
      {studentPhotoUrl(student.photo_path) ? <img src={studentPhotoUrl(student.photo_path)!} alt="Student passport photo" className="mx-auto mb-6 h-40 w-40 rounded-lg border-4 border-gold object-cover" /> : <img src={assetUrl(schoolLogo.url)} alt={`${SCHOOL_NAME} school emblem`} className="mx-auto mb-6 h-36 w-36 object-contain" />}
      <h1 className="text-center text-2xl font-semibold">{[student.first_name, student.middle_name, student.other_name].filter(Boolean).join(" ")}</h1>
      <p className="mt-2 text-center text-muted-foreground">{student.reg_no}</p>
      <p className={`my-6 flex items-center justify-center gap-2 border-y border-border py-4 font-semibold ${student.status === "active" ? "text-success" : student.status === "suspended" ? "text-destructive" : "text-primary"}`}><ShieldCheck className="h-5 w-5" />Status: {status}</p>
      <dl className="divide-y divide-border">{rows.map(([label, value]) => <div key={label} className="grid gap-1 py-4 sm:grid-cols-2 sm:gap-6"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-words font-medium">{value || "—"}</dd></div>)}</dl>
      <Button asChild variant="outline" className="mt-8"><Link to="/"><ArrowLeft className="h-4 w-4" />School website</Link></Button>
    </div>
  </main>;
}