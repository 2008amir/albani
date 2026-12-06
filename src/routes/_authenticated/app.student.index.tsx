import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { Loading, portalHead } from "@/components/app/bits";
import { useMyResults } from "@/components/app/StudentResult";
import { deptLabel, fmtDate, studentName, SCHOOL_NAME_AR } from "@/lib/school";
import { useMe } from "@/lib/me";
import { assetUrl } from "@/lib/asset-url";
import heroImg from "@/assets/quran-classroom.png.asset.json";

export const Route = createFileRoute("/_authenticated/app/student/")({
  staticData: { sitemap: false },
  head: () => portalHead("Student dashboard", "Your school profile and latest class results at Albani Katsina."),
  component: () => <RoleGate roles={["student"]}><StudentHome /></RoleGate>,
});

function StudentHome() {
  const { data: me } = useMe();
  const s = me!.student;
  const { data: results, isLoading } = useMyResults(s.id);
  const { data: subjects } = useQuery({
    queryKey: ["my-subjects", s.department, s.academic_year_id],
    queryFn: async () => (await supabase.from("subjects").select("id, academic_year_id").eq("department", s.department)).data?.filter((x) => !x.academic_year_id || x.academic_year_id === s.academic_year_id).length ?? 0,
  });
  const years = [...new Set((results ?? []).map((r: any) => (r.academic_years?.name ?? r.exams?.academic_years?.name)))];
  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-lg p-6 text-ink-foreground sm:p-8">
        <img src={assetUrl(heroImg.url)} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-r from-ink via-ink/85 to-ink/50" />
        <div className="relative">
        <p dir="rtl" lang="ar" className="font-arabic text-lg text-gold">{SCHOOL_NAME_AR}</p>
        <h1 className="mt-3 text-[2.4375rem] font-semibold leading-tight">Welcome, {s.first_name}</h1>
        <div className="mt-5 grid grid-cols-2 gap-5 text-[1.1667rem] leading-snug">
          {[["Full name", studentName(s)], ["Registration no.", s.reg_no], ["Department", deptLabel(s.department)], ["Subjects", subjects ?? "—"]].map(([k, v]) => (
            <div key={k as string}><p className="text-[0.5em] text-ink-foreground/60">{k}</p><p className="break-words font-semibold">{v}</p></div>))}
        </div>
        </div>
      </div>
      <div>
        <h2 className="mb-3 text-lg font-semibold">Latest result</h2>
        {isLoading ? <Loading /> : !results?.length ? <div className="card-surface p-6 text-sm text-muted-foreground">No published results yet.</div> : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.slice(0, 3).map((r: any) => (
              <Link key={r.id} to="/app/student/results" search={{ exam: r.exam_id }} className="card-surface p-5 transition-colors hover:border-primary/40">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">{fmtDate(r.exams?.exam_date)} · {(r.academic_years?.name ?? r.exams?.academic_years?.name)}</p>
                <p className="mt-2 font-semibold">{r.exams?.name}</p>
                <div className="mt-4 flex gap-6"><div><p className="text-xs text-muted-foreground">Total</p><p className="font-serif text-2xl font-semibold">{Number(r.total)}</p></div><div><p className="text-xs text-muted-foreground">Position</p><p className="font-serif text-2xl font-semibold">{r.position}</p></div></div>
              </Link>
            ))}
          </div>
        )}
        {years.length > 0 && <p className="mt-4 text-sm text-muted-foreground">Academic years on record: {years.join(", ")}</p>}
      </div>
    </div>
  );
}
