import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { Button } from "@/components/ui/button";
import { PageHeader, Loading, ErrorState, portalHead } from "@/components/app/bits";
import { Users, GraduationCap, ArrowUpRight } from "lucide-react";
import { assetUrl } from "@/lib/asset-url";
import heroImg from "@/assets/courtyard-gathering.png.asset.json";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMe } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

export const Route = createFileRoute("/_authenticated/app/dashboard")({
  staticData: { sitemap: false },
  head: () => portalHead("School dashboard", "Albani Katsina school overview, student enrolment and teacher statistics."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="dashboard"><Dashboard /></RoleGate>,
});

type Stats = { ts: number; tt: number; tti: number; ttt: number; tte: number; tsi: number; tst: number; tse: number; graduated: number;
  per_year: { name: string; islamiyya: number; tahfiz: number; extra: number }[]; growth: { month: string; count: number }[] };

function Dashboard() {
  const { data: me } = useMe();
  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => { const { data, error } = await supabase.rpc("dashboard_stats"); if (error) throw error; return data as unknown as Stats; },
  });
  const [range, setRange] = useState("12");
  const growth = useMemo(() => {
    if (!data) return [];
    let total = 0;
    const cum = data.growth.map((g) => ({ month: g.month, new: g.count, total: (total += g.count) }));
    return range === "all" ? cum : cum.slice(-Number(range));
  }, [data, range]);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  if (!data) return <Loading />;
  const s = data;
  const cards = [
    { k: "TS", label: "Total Students", v: s.ts, to: "/app/students", search: {} },
    { k: "TT", label: "Total Teachers", v: s.tt, to: "/app/teachers", search: {} },
    { k: "TTI", label: "Teachers in Islamiyya", v: s.tti, to: "/app/teachers", search: { dept: "islamiyya" } },
    { k: "TTT", label: "Teachers in Tahfiz", v: s.ttt, to: "/app/teachers", search: { dept: "tahfiz" } },
    { k: "TTE", label: "Teachers in Extra Lesson", v: s.tte, to: "/app/teachers", search: { dept: "extra" } },
    { k: "TSI", label: "Students in Islamiyya", v: s.tsi, to: "/app/students", search: { dept: "islamiyya" } },
    { k: "TST", label: "Students in Tahfiz", v: s.tst, to: "/app/students", search: { dept: "tahfiz" } },
    { k: "TSE", label: "Students in Extra Lesson", v: s.tse, to: "/app/students", search: { dept: "extra" } },
  ];
  return (
    <div>
      <PageHeader title="School overview" subtitle="Students, teachers and enrolment" actions={me?.primaryRole === "admin" ? <Button variant="outline" asChild><Link to="/app/updated-students"><Users className="h-4 w-4" />Updated Students</Link></Button> : undefined} />
      <div className="relative overflow-hidden rounded-xl p-4 sm:p-6">
      <img src={assetUrl(heroImg.url)} alt="Students gathered in the school courtyard" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-ink/70" />
      <p className="relative mb-4 font-serif text-xl font-semibold text-ink-foreground">At a glance</p>
      <div className="relative grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.filter((c) => !c.search.dept || departmentOptions(me).some((d) => d.value === c.search.dept)).map((c) => (
          <Link key={c.k} to={c.to as any} search={c.search as any} data-tone={c.k.startsWith("TT") ? "teachers" : "students"} className="portal-stat group min-w-0 rounded-lg border border-ink-foreground/25 bg-ink-foreground/10 p-4 text-ink-foreground shadow-lg backdrop-blur-md transition-colors hover:bg-background hover:text-foreground sm:p-5">
            <div className="flex items-center justify-between">{c.k.startsWith("TT") ? <Users className="h-4 w-4" /> : <GraduationCap className="h-4 w-4" />}<ArrowUpRight className="h-3.5 w-3.5 opacity-40 transition-opacity group-hover:opacity-100" /></div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">{c.v}</p>
            <p className="mt-1 text-sm text-ink-foreground/75 group-hover:text-primary">{c.label}<span className="sr-only"> ({c.k})</span></p>
          </Link>
        ))}
      </div>
      </div>
      <div className="mt-8 grid gap-8 xl:grid-cols-2">
        <section className="min-w-0 border-t border-border pt-5">
          <h2 className="text-lg font-semibold">Students per academic year</h2>
          <p className="mb-4 text-xs text-muted-foreground">Active students by department</p>
          {s.per_year.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">Add academic years to see this chart.</p> : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={s.per_year}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Legend />
                {departmentOptions(me).map((d, i) => <Bar key={d.value} dataKey={d.value} name={d.label} fill={`var(--chart-${i + 1})`} radius={[3, 3, 0, 0]} />)}
              </BarChart>
            </ResponsiveContainer>
          )}
        </section>
        <section className="min-w-0 border-t border-border pt-5">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div><h2 className="text-lg font-semibold">Student growth</h2><p className="text-xs text-muted-foreground">New registrations and cumulative total by month</p></div>
            <Select value={range} onValueChange={setRange}><SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="6">Last 6 months</SelectItem><SelectItem value="12">Last 12 months</SelectItem><SelectItem value="all">All time</SelectItem></SelectContent></Select>
          </div>
          {growth.length === 0 ? <p className="py-16 text-center text-sm text-muted-foreground">No students registered yet.</p> : (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={growth}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="month" fontSize={12} /><YAxis allowDecimals={false} fontSize={12} /><Tooltip /><Legend />
                <Line type="monotone" dataKey="total" name="Total" stroke="var(--chart-1)" strokeWidth={2} />
                <Line type="monotone" dataKey="new" name="New" stroke="var(--chart-2)" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </section>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Graduated students on record: {s.graduated}</p>
    </div>
  );
}
