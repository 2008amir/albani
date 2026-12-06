import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, EmptyState, TableWrap, StatusBadge, FilterToolbar, portalHead } from "@/components/app/bits";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDateTime, studentName } from "@/lib/school";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/teacher/history")({
  staticData: { sitemap: false },
  head: () => portalHead("Teacher result history", "Your class and subject examination submissions at Albani Katsina."),
  component: () => <RoleGate roles={["teacher"]}><History /></RoleGate>,
});

function History() {
  const { data: me } = useMe();
  const t = me?.teacher;
  const [f, setF] = useState({ date: "", exam: "all", dept: "all", year: "all", status: "all" });
  const { data, isLoading } = useQuery({
    enabled: !!t,
    queryKey: ["teacher-history", t?.id],
    queryFn: async () => (await supabase.from("result_items").select("*, academic_years(name), exams(id, name, department, status, academic_year_id, academic_years(name)), students(reg_no, first_name, second_name, other_name, academic_year_id, academic_years(name)), subjects(name)").eq("teacher_id", t?.id ?? "").order("updated_at", { ascending: false }).limit(1000)).data ?? [],
  });
  const all = (data ?? []) as any[];
  const exams = [...new Map(all.map((i) => [i.exams?.id, i.exams])).values()].filter(Boolean);
  const years = [...new Map(all.map((i) => [i.class_year_id ?? i.exams?.academic_year_id, i.academic_years?.name ?? i.exams?.academic_years?.name])).entries()];
  const rows = all.filter((i) => (f.exam === "all" || i.exam_id === f.exam) && (f.dept === "all" || i.exams?.department === f.dept) && (f.year === "all" || (i.class_year_id ?? i.exams?.academic_year_id) === f.year)
    && (f.status === "all" || i.status === f.status) && (!f.date || (i.submitted_at ?? i.updated_at).startsWith(f.date)));
  return (
    <div>
      <PageHeader title="Result history" subtitle="Your submissions across examinations. Published results can only be corrected by the administration." />
      <FilterToolbar>
        <Input type="date" aria-label="Date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        <Select value={f.exam} onValueChange={(v) => setF({ ...f, exam: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All exams</SelectItem>{exams.map((e: any) => <SelectItem key={e.id} value={e.id}>{e.name}</SelectItem>)}</SelectContent></Select>
        <Select value={f.dept} onValueChange={(v) => setF({ ...f, dept: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All departments</SelectItem>{(t?.departments ?? []).map((d) => <SelectItem key={d} value={d}>{deptLabel(d)}</SelectItem>)}</SelectContent></Select>
        <Select value={f.year} onValueChange={(v) => setF({ ...f, year: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All classes</SelectItem>{years.map(([id, n]) => <SelectItem key={id} value={id}>{n}</SelectItem>)}</SelectContent></Select>
        <Select value={f.status} onValueChange={(v) => setF({ ...f, status: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All statuses</SelectItem>{["draft", "submitted", "returned", "approved"].map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent></Select>
      </FilterToolbar>
      {isLoading ? <Loading /> : !rows.length ? <EmptyState title="No submissions found" /> : (
        <TableWrap><Table><TableHeader><TableRow><TableHead>Exam</TableHead><TableHead>Class</TableHead><TableHead>Reg. number</TableHead><TableHead>Student</TableHead><TableHead>Subject</TableHead><TableHead>CA</TableHead><TableHead>Exam</TableHead><TableHead>Total</TableHead><TableHead>Grade</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((i) => (
            <TableRow key={i.id}><TableCell>{i.exams?.name}</TableCell><TableCell>{i.academic_years?.name ?? i.exams?.academic_years?.name}</TableCell><TableCell className="font-mono text-xs">{i.students?.reg_no}</TableCell><TableCell>{i.students && studentName(i.students)}</TableCell><TableCell>{i.subjects?.name}</TableCell>
              <TableCell>{i.ca != null ? Number(i.ca) : "—"}</TableCell><TableCell>{i.exam != null ? Number(i.exam) : "—"}</TableCell><TableCell>{Number(i.total)}</TableCell><TableCell>{i.grade}</TableCell><TableCell className="whitespace-nowrap text-xs">{fmtDateTime(i.submitted_at)}</TableCell>
              <TableCell><StatusBadge status={i.exams?.status === "published" ? "published" : i.status} /></TableCell></TableRow>))}</TableBody></Table></TableWrap>
      )}
    </div>
  );
}
