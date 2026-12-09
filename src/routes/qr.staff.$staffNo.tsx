import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { studentPhotoUrl } from "@/lib/student-qr";
import { getStaffQrDetails } from "@/lib/staff-qr.functions";
import { STAFF_NO_RE, staffDepartments, staffTitle } from "@/lib/staff-card";
import { SCHOOL_NAME, SCHOOL_NAME_AR, fmtDate } from "@/lib/school";
import { assetUrl } from "@/lib/asset-url";
import schoolLogo from "@/assets/school-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { portalHead } from "@/components/app/bits";

const detailsQuery = (staffNo: string) => queryOptions({
  queryKey: ["staff-qr", staffNo],
  queryFn: () => getStaffQrDetails({ data: { staffNo } }),
  staleTime: 0,
});

export const Route = createFileRoute("/qr/staff/$staffNo")({
  staticData: { sitemap: false },
  head: () => portalHead("Staff identity", "Staff identity details at Albani Katsina."),
  loader: async ({ params, context }) => {
    if (!STAFF_NO_RE.test(params.staffNo.toUpperCase())) throw notFound();
    const staff = await context.queryClient.ensureQueryData(detailsQuery(params.staffNo));
    if (!staff) throw notFound();
  },
  component: StaffIdentity,
  errorComponent: () => <main className="mx-auto max-w-lg px-6 py-20 text-center"><h1 className="text-2xl">Staff details are unavailable</h1><p className="mt-3 text-muted-foreground">Please try again in a moment.</p><Button asChild className="mt-6"><Link to="/">Back to school website</Link></Button></main>,
  notFoundComponent: () => <main className="mx-auto max-w-lg px-6 py-20 text-center"><h1 className="text-2xl">Staff member not found</h1><p className="mt-3 text-muted-foreground">This ID number is not in the school records.</p><Button asChild className="mt-6"><Link to="/">Back to school website</Link></Button></main>,
});

function StaffIdentity() {
  const { staffNo } = Route.useParams();
  const { data: staff } = useSuspenseQuery(detailsQuery(staffNo));
  if (!staff) return null;
  const status = staff.status === "active" ? "Active" : "Suspension";
  const rows = [["Name", staff.full_name], ["Title", staffTitle(staff.title)], ["Department", staffDepartments(staff)], ["ID number", staff.staff_no], ["Enrolled date", fmtDate(staff.enrolled_at)]];
  const photo = studentPhotoUrl(staff.photo_path);
  return <main className="min-h-screen bg-background">
    <header className="border-b border-border bg-ink px-6 py-6 text-ink-foreground">
      <div className="mx-auto max-w-2xl"><p className="font-serif text-2xl font-semibold">{SCHOOL_NAME}</p><p dir="rtl" lang="ar" className="mt-2 text-left font-arabic text-lg text-gold">{SCHOOL_NAME_AR}</p></div>
    </header>
    <div className="mx-auto max-w-2xl px-6 py-8">
      {photo ? <img src={photo} alt="Staff passport photo" className="mx-auto mb-6 h-40 w-40 rounded-lg border-4 border-gold object-cover" /> : <img src={assetUrl(schoolLogo.url)} alt={`${SCHOOL_NAME} school emblem`} className="mx-auto mb-6 h-36 w-36 object-contain" />}
      <h1 className="text-center text-2xl font-semibold">{staff.full_name}</h1>
      <p className="mt-2 text-center text-muted-foreground">{staffTitle(staff.title)} · {staff.staff_no}</p>
      <p className={`my-6 flex items-center justify-center gap-2 border-y border-border py-4 font-semibold ${staff.status === "active" ? "text-success" : "text-destructive"}`}><ShieldCheck className="h-5 w-5" />Status: {status}</p>
      <dl className="divide-y divide-border">{rows.map(([label, value]) => <div key={label} className="grid gap-1 py-4 sm:grid-cols-2 sm:gap-6"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="break-words font-medium">{value || "—"}</dd></div>)}</dl>
      <Button asChild variant="outline" className="mt-8"><Link to="/"><ArrowLeft className="h-4 w-4" />School website</Link></Button>
    </div>
  </main>;
}
