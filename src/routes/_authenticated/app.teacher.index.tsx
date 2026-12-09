import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { Loading, StatusBadge, portalHead } from "@/components/app/bits";
import { Layers, BookOpen, Users, ClipboardPen, GraduationCap } from "lucide-react";
import { deptLabel, DEPARTMENTS, SCHOOL_NAME_AR } from "@/lib/school";
import { assetUrl } from "@/lib/asset-url";
import heroImg from "@/assets/classroom-learning.png.asset.json";
import { useMe } from "@/lib/me";
import { teacherClasses } from "@/lib/teacher-classes";
import { staffCardsQuery } from "@/lib/staff-card";
import { StaffProfileForm } from "@/components/app/StaffProfileForm";

export const Route = createFileRoute("/_authenticated/app/teacher/")({
  staticData: { sitemap: false },
  head: () => portalHead("Teacher dashboard", "Your assigned classes and examination progress at Albani Katsina."),
  component: () => <RoleGate roles={["teacher"]}><TeacherHome /></RoleGate>,
});

function TeacherHome() {
  const { data: me } = useMe();
  const t = me?.teacher;
  const { data, isLoading } = useQuery({
    enabled: !!t,
    queryKey: ["teacher-dash", t?.id],
    queryFn: async () => {
      if (!t) return { subjects: 0, students: 0, perClass: [], pending: [] };
      const { data: asg } = await supabase.from("teacher_assignments").select("subject_id, academic_year_id, subjects(name, department), academic_years(name)").eq("teacher_id", t.id);
      const { data: students } = await supabase.from("students").select("id, department, academic_year_id").eq("status", "active");
      const { data: exams } = await supabase.from("exams").select("id, name, department, academic_year_id, class_year_ids, status, academic_years(name)").in("department", t.departments.length ? t.departments : ["islamiyya"]).eq("status", "open").order("created_at", { ascending: false });
      const { data: items } = await supabase.from("result_items").select("exam_id, student_id, subject_id, status").eq("teacher_id", t.id);
      const a = (asg ?? []) as any[];
      const st = (students ?? []).filter((s) => a.some((x) => x.academic_year_id === s.academic_year_id && x.subjects?.department === s.department));
      const perClass = teacherClasses(a, st);
      const pending = (exams ?? []).map((e: any) => {
        const subs = a.filter((x) => e.class_year_ids.includes(x.academic_year_id) && x.subjects?.department === e.department);
        const studs = st.filter((s) => e.class_year_ids.includes(s.academic_year_id) && s.department === e.department);
        const required = studs.reduce((count, student) => count + subs.filter((assignment) => assignment.academic_year_id === student.academic_year_id).length, 0);
        const done = (items ?? []).filter((i) => i.exam_id === e.id && (i.status === "submitted" || i.status === "approved")).length;
        const returned = (items ?? []).filter((i) => i.exam_id === e.id && i.status === "returned").length;
        return { ...e, required, done, returned };
      }).filter((e) => e.required > 0);
      return { subjects: a.length, students: st.length, perClass, pending };
    },
  });
  const { data: cards } = useQuery(staffCardsQuery);
  const myCard = cards?.find((c) => c.user_id === me?.id);
  if (!t) return <Loading />;
  const stats = data ? [
    { k: "Departments", v: t.departments.length, icon: Layers },
    { k: "Assigned subjects", v: data.subjects, icon: BookOpen },
    { k: "Assigned students", v: data.students, icon: Users },
    { k: "Exams to mark", v: data.pending.filter((p) => p.done < p.required).length, icon: ClipboardPen },
  ] : [];
  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl text-ink-foreground shadow-lg">
        <img src={assetUrl(heroImg.url)} alt="Students learning in an Albani Katsina classroom" className="absolute inset-0 h-full w-full object-cover" fetchPriority="high" />
        <div className="absolute inset-0 bg-linear-to-br from-ink/95 via-ink/80 to-primary/60" />
        <div className="relative p-6 sm:p-10">
          <p dir="rtl" lang="ar" className="font-arabic text-lg text-gold">{SCHOOL_NAME_AR}</p>
          <p className="mt-4 text-xs font-semibold uppercase tracking-[0.25em] text-gold">Teacher portal</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl">Welcome, {t.full_name}</h1>
          <div className="mt-3 flex flex-wrap gap-2">{t.departments.map((d) => <span key={d} className="rounded-full border border-ink-foreground/25 bg-ink-foreground/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">{DEPARTMENTS.find((x) => x.value === d)?.teacherCode} · {deptLabel(d)}</span>)}</div>
          {isLoading || !data ? <div className="mt-8"><Loading /></div> : (
            <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {stats.map(({ k, v, icon: Icon }) => (
                <div key={k} className="rounded-xl border border-ink-foreground/15 bg-ink-foreground/10 p-4 backdrop-blur-md">
                  <Icon className="h-5 w-5 text-gold" />
                  <p className="mt-3 font-serif text-3xl font-semibold">{v}</p>
                  <p className="text-xs text-ink-foreground/75 sm:text-sm">{k}</p>
                </div>))}
            </div>
          )}
        </div>
      </section>
      {data && <>
        <section>
          <div className="mb-4 flex items-end justify-between gap-2"><div><h2 className="font-serif text-xl font-semibold">Exams recording</h2><p className="text-sm text-muted-foreground">Tap an exam to upload your marks</p></div></div>
          {!data.pending.length ? <div className="card-surface p-6 text-sm text-muted-foreground">No exam is recording marks right now. When the school starts one, it will appear here.</div> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.pending.map((e) => {
                const pct = e.required ? Math.round((e.done / e.required) * 100) : 0;
                return (
                  <Link key={e.id} to="/app/teacher/results/$dept" params={{ dept: e.department }} search={{ exam: e.id }} className="card-surface group p-5 transition hover:-translate-y-0.5 hover:border-primary/50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"><ClipboardPen className="h-3.5 w-3.5" />Recording started</span>
                      <StatusBadge status={e.returned ? "returned" : e.done === 0 ? "not_started" : e.done < e.required ? "draft" : "submitted"} />
                    </div>
                    <p className="mt-3 font-serif text-lg font-semibold">{e.name}</p>
                    <p className="text-sm text-muted-foreground">{deptLabel(e.department)} · {e.class_year_ids.length} classes</p>
                    <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} /></div>
                    <p className="mt-2 text-xs text-muted-foreground">{e.done} of {e.required} marks submitted</p>
                  </Link>);
              })}
            </div>
          )}
        </section>
        <section>
          <h2 className="mb-4 font-serif text-xl font-semibold">My classes</h2>
          {!data.perClass.length ? <div className="card-surface p-6 text-sm text-muted-foreground">No subject assignments yet — ask the administrator.</div> : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {data.perClass.map((c) => (
                <Link key={c.key} to="/app/teacher/classes/$dept/$year" params={{ dept: c.dept, year: c.key.slice(c.key.indexOf(":") + 1) }} className="card-surface flex items-center gap-4 p-5 transition hover:border-primary/50">
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold/15 text-gold"><GraduationCap className="h-6 w-6" /></div>
                  <div className="min-w-0"><p className="truncate font-semibold">{c.name}</p><p className="text-sm text-muted-foreground">{deptLabel(c.dept)} · {c.count} student{c.count === 1 ? "" : "s"}</p></div>
                </Link>))}
            </div>
          )}
        </section>
      </>}
      {myCard && <section>
        <StaffProfileForm card={myCard} />
        <p className="mt-3 text-sm text-muted-foreground">Your ID number is {myCard.staff_no}. <Link to="/app/my-id-card" className="font-medium text-primary underline-offset-4 hover:underline">View and download your ID card</Link></p>
      </section>}
    </div>
  );
}
