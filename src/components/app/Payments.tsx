import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Loading, ErrorState, EmptyState, TableWrap, StatusBadge } from "@/components/app/bits";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDateTime, fmtMoney, studentName, DEPARTMENTS } from "@/lib/school";
import { useMe } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

export function PaymentsTable({ kind, status }: { kind: "registration" | "school"; status: "verified" | "awaiting" | "not_received" }) {
  const { data: me } = useMe();
  const [selectedDept, setDept] = useState("all");
  const dept = me?.primaryRole === "headmaster" ? me.headmasterDepartment ?? "all" : selectedDept;
  const { data, isLoading, error } = useQuery({
    queryKey: ["payments", kind, status, dept],
    queryFn: async () => {
      let q = supabase.from("payments").select("*, students(id, reg_no, first_name, second_name, other_name)").eq("kind", kind).eq("status", status).order("submitted_at", { ascending: false });
      if (dept !== "all") q = q.eq("department", dept as any);
      const { data, error } = await q;
      if (error) throw error;
      return data as any[];
    },
  });
  return (
    <div>
      <Tabs value={dept} onValueChange={setDept} className="mb-4"><TabsList>{me?.primaryRole !== "headmaster" && <TabsTrigger value="all">All</TabsTrigger>}{departmentOptions(me).map((d) => <TabsTrigger key={d.value} value={d.value}>{d.label}</TabsTrigger>)}</TabsList></Tabs>
      {isLoading ? <Loading /> : error ? <ErrorState error={error} /> : !data?.length ? <EmptyState title={status === "awaiting" ? "Nothing awaiting verification" : "No payments"} /> : (
        <TableWrap><Table><TableHeader><TableRow><TableHead>Student</TableHead><TableHead>Reg. number</TableHead><TableHead>Department</TableHead><TableHead>Amount</TableHead><TableHead>Submitted</TableHead>{status !== "awaiting" && <TableHead>Verified / checked</TableHead>}<TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{data.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-medium"><Link to="/app/payments/$id" params={{ id: p.id }} className="hover:text-primary">{p.students && studentName(p.students)}</Link></TableCell>
              <TableCell className="font-mono text-xs">{p.students?.reg_no}</TableCell><TableCell>{deptLabel(p.department)}</TableCell><TableCell>{fmtMoney(p.amount)}</TableCell>
              <TableCell>{fmtDateTime(p.submitted_at)}</TableCell>{status !== "awaiting" && <TableCell>{fmtDateTime(p.verified_at)}</TableCell>}
              <TableCell><Link to="/app/payments/$id" params={{ id: p.id }}><StatusBadge status={p.status} /></Link></TableCell>
            </TableRow>))}</TableBody></Table></TableWrap>
      )}
    </div>
  );
}
