import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Printer, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, TableWrap, FilterToolbar, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDate, fmtDateTime, studentName, SCHOOL_NAME, SCHOOL_NAME_AR, DEPARTMENTS } from "@/lib/school";
import { summarize } from "@/lib/fees";

export const Route = createFileRoute("/_authenticated/app/reports")({
  head: () => portalHead("Reports", "Generate school record, examination and fee reports for Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="dashboard"><Reports /></RoleGate>,
});

type Report = { title: string; cols: string[]; rows: (string | number)[][] };

const REPORTS: Record<string, { label: string; run: () => Promise<Report> }> = {
  students: { label: "Student list", run: async () => {
    const { data, error } = await supabase.from("students").select("*, academic_years(name)").in("status", ["active", "suspended"]).order("reg_no"); if (error) throw error;
    return { title: "Student list", cols: ["Reg. number", "Name", "Department", "Academic year", "Phone", "Status"], rows: data.map((s: any) => [s.reg_no, studentName(s), deptLabel(s.department), s.academic_years?.name, s.phone ?? "", s.status]) };
  } },
  teachers: { label: "Teacher list", run: async () => {
    const { data, error } = await supabase.from("teachers").select("*, teacher_departments(department)").order("full_name"); if (error) throw error;
    return { title: "Teacher list", cols: ["Name", "Username", "Email", "Departments", "Status"], rows: data.map((t: any) => [t.full_name, t.username, t.email, t.teacher_departments.map((d: any) => deptLabel(d.department)).join(", "), t.active ? "active" : "inactive"]) };
  } },
  depts: { label: "Department statistics", run: async () => {
    const { data, error } = await supabase.rpc("dashboard_stats"); if (error) throw error; const s = data as any;
    return { title: "Department statistics", cols: ["Department", "Students", "Teachers"], rows: [["Islamiyya", s.tsi, s.tti], ["Tahfiz", s.tst, s.ttt], ["Extra Lesson", s.tse, s.tte], ["Total", s.ts, s.tt]] };
  } },
  results: { label: "Examination results (all published)", run: async () => {
    const { data, error } = await supabase.from("results").select("*, students(reg_no, first_name, second_name, other_name, department), exams(name, academic_years(name))").order("exam_id").order("position"); if (error) throw error;
    return { title: "Examination results", cols: ["Exam", "Year", "Reg. number", "Student", "Department", "Total", "Average", "Position"], rows: data.map((r: any) => [r.exams?.name, r.exams?.academic_years?.name, r.students?.reg_no, studentName(r.students), deptLabel(r.students?.department), Number(r.total), Number(r.average), r.position]) };
  } },
  collections: { label: "Fee collection (verified payments)", run: async () => {
    const { data, error } = await supabase.from("payments").select("*, students(reg_no, first_name, second_name, other_name)").eq("status", "verified").order("verified_at", { ascending: false }); if (error) throw error;
    return { title: "Fee collection", cols: ["Verified", "Type", "Reg. number", "Student", "Department", "Amount (₦)"], rows: data.map((p: any) => [fmtDateTime(p.verified_at), p.kind, p.students?.reg_no, studentName(p.students), deptLabel(p.department), Number(p.amount)]) };
  } },
  outstanding: { label: "Outstanding school fees", run: async () => {
    await supabase.rpc("refresh_all_fees");
    const { data, error } = await supabase.from("students").select("reg_no, first_name, second_name, other_name, department, fee_periods(*)").eq("status", "active").order("reg_no"); if (error) throw error;
    const rows = (data as any[]).map((s) => ({ s, sum: summarize(s.fee_periods) })).filter((x) => x.sum.outstanding > 0);
    return { title: "Outstanding school fees", cols: ["Reg. number", "Student", "Department", "Unpaid periods", "Outstanding (₦)", "Oldest due"], rows: rows.map(({ s, sum }) => [s.reg_no, studentName(s), deptLabel(s.department), sum.unpaidPeriods, sum.outstanding, fmtDate(sum.nextDue)]) };
  } },
  registration: { label: "Registration payments", run: async () => {
    const { data, error } = await supabase.from("payments").select("*, students(reg_no, first_name, second_name, other_name)").eq("kind", "registration").order("submitted_at", { ascending: false }); if (error) throw error;
    return { title: "Registration payments", cols: ["Submitted", "Reg. number", "Student", "Department", "Amount (₦)", "Status", "Checked"], rows: data.map((p: any) => [fmtDateTime(p.submitted_at), p.students?.reg_no, studentName(p.students), deptLabel(p.department), Number(p.amount), p.status, fmtDateTime(p.verified_at)]) };
  } },
  graduated: { label: "Graduated students", run: async () => {
    const { data, error } = await supabase.from("students").select("*, academic_years(name)").eq("status", "graduated").order("reg_no"); if (error) throw error;
    return { title: "Graduated students", cols: ["Reg. number", "Name", "Department", "Final year", "Graduated"], rows: data.map((s: any) => [s.reg_no, studentName(s), deptLabel(s.department), s.academic_years?.name, fmtDate(s.graduated_at)]) };
  } },
};

function csv(r: Report) {
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  return [r.cols.map(esc).join(","), ...r.rows.map((row) => row.map(esc).join(","))].join("\n");
}

function Reports() {
  const [key, setKey] = useState("students");
  const [dept, setDept] = useState("all");
  const [rep, setRep] = useState<Report | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setRep(await REPORTS[key].run()); } catch (e) { toast.error(e instanceof Error ? e.message : (e as any)?.message); } finally { setBusy(false); }
  };
  const deptCol = rep?.cols.indexOf("Department") ?? -1;
  const rows = rep ? rep.rows.filter((r) => dept === "all" || deptCol < 0 || r[deptCol] === deptLabel(dept)) : [];
  const download = () => {
    if (!rep) return;
    const blob = new Blob(["\uFEFF" + csv({ ...rep, rows })], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${rep.title.toLowerCase().replace(/\s+/g, "-")}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  };
  return (
    <div>
      <div className="print:hidden">
        <PageHeader title="Reports" subtitle="Exports from live records. Use Print to save as PDF." />
        <FilterToolbar>
          <Select value={key} onValueChange={(v) => { setKey(v); setRep(null); }}><SelectTrigger className="sm:w-80"><SelectValue /></SelectTrigger><SelectContent>{Object.entries(REPORTS).map(([k, r]) => <SelectItem key={k} value={k}>{r.label}</SelectItem>)}</SelectContent></Select>
          <Select value={dept} onValueChange={setDept}><SelectTrigger className="sm:w-48"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All departments</SelectItem>{DEPARTMENTS.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select>
          <Button onClick={run} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Generate</Button>
          {rep && <><Button variant="outline" onClick={download}><Download className="h-4 w-4" />CSV</Button><Button variant="outline" onClick={() => window.print()}><Printer className="h-4 w-4" />Print / PDF</Button></>}
        </FilterToolbar>
      </div>
      {rep && (
        <div>
          <div className="mb-4 text-center">
            <p className="font-serif text-xl font-semibold">{SCHOOL_NAME}</p><p dir="rtl" lang="ar" className="font-arabic text-lg">{SCHOOL_NAME_AR}</p>
            <p className="mt-1 text-sm">{rep.title}{dept !== "all" ? ` — ${deptLabel(dept)}` : ""} · generated {fmtDateTime(new Date().toISOString())} · {rows.length} rows</p>
          </div>
          <TableWrap><Table><TableHeader><TableRow>{rep.cols.map((c) => <TableHead key={c}>{c}</TableHead>)}</TableRow></TableHeader>
            <TableBody>{rows.length === 0 ? <TableRow><TableCell colSpan={rep.cols.length} className="text-center text-muted-foreground">No records</TableCell></TableRow> : rows.map((r, i) => <TableRow key={i}>{r.map((v, j) => <TableCell key={j}>{v}</TableCell>)}</TableRow>)}</TableBody></Table></TableWrap>
        </div>
      )}
    </div>
  );
}
