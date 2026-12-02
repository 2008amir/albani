import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Loading, ErrorState, EmptyState, TableWrap, StatusBadge, FilterToolbar } from "@/components/app/bits";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DEPARTMENTS, deptLabel, studentName, fmtDate } from "@/lib/school";
import { useYears } from "@/lib/queries";
import { useMe } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

const PAGE = 50;

export function StudentList({ status, dept: selectedDept, onDept }: { status: "active" | "graduated"; dept?: string; onDept: (d?: string) => void }) {
  const { data: me } = useMe();
  const dept = me?.primaryRole === "headmaster" ? me.headmasterDepartment ?? undefined : selectedDept;
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [year, setYear] = useState("all");
  const [state, setState] = useState(status === "active" ? "current" : "graduated");
  const [page, setPage] = useState(0);
  const { data: years } = useYears();
  const { data, isLoading, error } = useQuery({
    queryKey: ["students", status, q, dept, year, state, page],
    queryFn: async () => {
      let query = supabase.from("students").select("*, academic_years(name)", { count: "exact" }).order("reg_no", { ascending: true }).range(page * PAGE, page * PAGE + PAGE - 1);
      if (status === "graduated") query = query.eq("status", "graduated");
      else if (state === "current") query = query.in("status", ["active", "suspended"]);
      else query = query.eq("status", state as "active" | "suspended");
      if (dept) query = query.eq("department", dept as any);
      if (year !== "all") query = query.eq("academic_year_id", year);
      const t = q.trim();
      if (t) query = query.or(`reg_no.ilike.%${t}%,first_name.ilike.%${t}%,second_name.ilike.%${t}%,other_name.ilike.%${t}%`);
      const { data, error, count } = await query;
      if (error) throw error;
      return { rows: data, count: count ?? 0 };
    },
  });
  return (
    <>
      <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Name or registration number" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} /></div>}>
        <Select value={dept ?? "all"} onValueChange={(v) => { onDept(v === "all" ? undefined : v); setPage(0); }}><SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{me?.primaryRole !== "headmaster" && <SelectItem value="all">All departments</SelectItem>}{departmentOptions(me).map((d) => <SelectItem key={d.value} value={d.value}>{d.studentCode} — {d.label}</SelectItem>)}</SelectContent></Select>
        <Select value={year} onValueChange={(v) => { setYear(v); setPage(0); }}><SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="all">All academic years</SelectItem>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select>
        {status === "active" && <Select value={state} onValueChange={(v) => { setState(v); setPage(0); }}><SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="current">Active & suspended</SelectItem><SelectItem value="active">Active only</SelectItem><SelectItem value="suspended">Suspended only</SelectItem></SelectContent></Select>}
      </FilterToolbar>
      {isLoading ? <Loading /> : error ? <ErrorState error={error} /> : !data?.rows.length ? <EmptyState title="No students found" body="Adjust the filters, or register a new student." /> : (
        <>
          <TableWrap>
            <Table>
              <TableHeader><TableRow><TableHead>Reg. number</TableHead><TableHead>Name</TableHead><TableHead>Department</TableHead><TableHead>Academic year</TableHead><TableHead>{status === "graduated" ? "Graduated" : "Status"}</TableHead></TableRow></TableHeader>
              <TableBody>
                {data.rows.map((s: any) => (
                  <TableRow key={s.id} className="cursor-pointer" onClick={() => nav({ to: "/app/students/$id", params: { id: s.id } })}>
                    <TableCell className="font-mono text-sm"><Link to="/app/students/$id" params={{ id: s.id }}>{s.reg_no}</Link></TableCell>
                    <TableCell className="font-medium">{studentName(s)}</TableCell>
                    <TableCell>{deptLabel(s.department)}</TableCell>
                    <TableCell>{s.academic_years?.name}</TableCell>
                    <TableCell>{status === "graduated" ? fmtDate(s.graduated_at) : <StatusBadge status={s.status} />}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableWrap>
          <div className="mt-3 flex items-center justify-between text-sm text-muted-foreground">
            <span>{data.count} student{data.count === 1 ? "" : "s"}</span>
            <div className="flex gap-2"><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><Button size="sm" variant="outline" disabled={(page + 1) * PAGE >= data.count} onClick={() => setPage(page + 1)}>Next</Button></div>
          </div>
        </>
      )}
    </>
  );
}
