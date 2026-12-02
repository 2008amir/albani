import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Search, BellRing, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, EmptyState, TableWrap, StatusBadge, Confirm, errMsg, FilterToolbar, portalHead } from "@/components/app/bits";
import { PaymentsTable } from "@/components/app/Payments";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FeeConfigs, AccountDetails } from "@/components/app/FeeSettings";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DEPARTMENTS, fmtDate, fmtDateTime, fmtMoney, studentName, type Department } from "@/lib/school";
import { summarize } from "@/lib/fees";
import { sendFeeReminders } from "@/lib/admin.functions";
import { useMe, canDo } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

export const Route = createFileRoute("/_authenticated/app/fees")({
  staticData: { sitemap: false },
  head: () => portalHead("School Fee", "Manage student school fee balances and payment records at Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="fees"><Fees /></RoleGate>,
});

function Fees() {
  const { data: me } = useMe();
  const [selectedDept, setDept] = useState<Department>("islamiyya");
  const dept = me?.primaryRole === "headmaster" && me.headmasterDepartment ? me.headmasterDepartment : selectedDept;
  const [filter, setFilter] = useState<"all" | "paid" | "unpaid">("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["fee-students", dept],
    queryFn: async () => {
      await supabase.rpc("refresh_all_fees");
      const { data, error } = await supabase.from("students").select("id, reg_no, first_name, second_name, other_name, fee_periods(*), payments(*)").eq("department", dept).eq("status", "active").order("reg_no");
      if (error) throw error;
      // newly enrolled students only appear once their first billing cycle has started
      return (data as any[]).filter((s) => s.fee_periods?.length).map((s) => ({ ...s, sum: summarize(s.fee_periods) }));
    },
  });
  const rows = (data ?? []).filter((s) => {
    const t = q.trim().toLowerCase();
    if (t && !s.reg_no.toLowerCase().includes(t) && !studentName(s).toLowerCase().includes(t)) return false;
    if (filter === "paid") return s.sum.outstanding <= 0;
    if (filter === "unpaid") return s.sum.outstanding > 0;
    return true;
  });
  const remind = async () => {
    setSending(true);
    try {
      const r = await sendFeeReminders({ data: { department: dept } });
      toast.success(`In-app reminders: ${r.sent} sent, ${r.skipped} already reminded today, ${r.failed} failed. SMS/email is not configured.`);
    } catch (e) { toast.error(errMsg(e)); } finally { setSending(false); }
  };
  return (
    <div>
      <PageHeader title="School Fee" subtitle="Student balances, payments, fee amounts and bank details" />
      <Tabs defaultValue="students">
        <TabsList className="mb-4 flex-wrap"><TabsTrigger value="students">Students</TabsTrigger><TabsTrigger value="paid">Paid</TabsTrigger><TabsTrigger value="not">Not received</TabsTrigger><TabsTrigger value="fees">Fee amount</TabsTrigger><TabsTrigger value="details">Payment details</TabsTrigger></TabsList>
        <TabsContent value="paid"><PaymentsTable kind="school" status="verified" /></TabsContent>
        <TabsContent value="not"><PaymentsTable kind="school" status="not_received" /></TabsContent>
        <TabsContent value="fees"><FeeConfigs /></TabsContent>
        <TabsContent value="details"><AccountDetails /></TabsContent>
        <TabsContent value="students">
      <Tabs value={dept} onValueChange={(v) => setDept(v as Department)} className="mb-4"><TabsList>{departmentOptions(me).map((d) => <TabsTrigger key={d.value} value={d.value}>{d.label}</TabsTrigger>)}</TabsList></Tabs>
      <FilterToolbar search={<div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search name or reg. number" value={q} onChange={(e) => setQ(e.target.value)} /></div>}>
        <Tabs value={filter} onValueChange={(v) => setFilter(v as any)}><TabsList><TabsTrigger value="all">All</TabsTrigger><TabsTrigger value="paid">Paid</TabsTrigger><TabsTrigger value="unpaid">Not paid</TabsTrigger></TabsList></Tabs>
        {filter === "unpaid" && canDo(me, "fees", "edit") && <Confirm title="Send fee reminders?" body="Every student in this department with an outstanding balance receives an in-app notification. Students already reminded today are skipped." confirmLabel="Send reminders" onConfirm={remind}
          trigger={<Button disabled={sending}>{sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />}Send reminder</Button>} />}
      </FilterToolbar>
      {isLoading ? <Loading /> : error ? <ErrorState error={error} /> : !rows.length ? <EmptyState title="No students" body="Students appear here once their first billing cycle after enrolment has started." /> : (
        <TableWrap><Table><TableHeader><TableRow><TableHead>Reg. number</TableHead><TableHead>Student</TableHead><TableHead>Total due</TableHead><TableHead>Paid</TableHead><TableHead>Outstanding</TableHead><TableHead>Next due</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
          <TableBody>{rows.map((s) => (
            <TableRow key={s.id} className="cursor-pointer" onClick={() => setOpen(s)}>
              <TableCell className="font-mono text-xs">{s.reg_no}</TableCell><TableCell className="font-medium">{studentName(s)}</TableCell>
              <TableCell>{fmtMoney(s.sum.totalDue)}</TableCell><TableCell>{fmtMoney(s.sum.totalPaid)}</TableCell><TableCell className="font-semibold">{fmtMoney(s.sum.outstanding)}</TableCell>
              <TableCell>{fmtDate(s.sum.nextDue)}</TableCell><TableCell><StatusBadge status={s.sum.outstanding <= 0 ? "paid" : s.sum.overdue ? "overdue" : "due"} /></TableCell>
            </TableRow>))}</TableBody></Table></TableWrap>
      )}
        </TabsContent>
      </Tabs>
      <Dialog open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>{open && `${studentName(open)} — ${open.reg_no}`}</DialogTitle></DialogHeader>
          {open && <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-sm">{[["Due", open.sum.totalDue], ["Paid", open.sum.totalPaid], ["Outstanding", open.sum.outstanding]].map(([k, v]) => <div key={k} className="card-surface p-3"><p className="text-muted-foreground">{k}</p><p className="font-serif text-xl font-semibold">{fmtMoney(v)}</p></div>)}</div>
            <h3 className="font-semibold">Monthly periods</h3>
            <TableWrap><Table><TableHeader><TableRow><TableHead>Period</TableHead><TableHead>Due</TableHead><TableHead>Paid</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>
              {[...open.fee_periods].sort((a: any, b: any) => a.period_start.localeCompare(b.period_start)).map((p: any) => <TableRow key={p.id}><TableCell>{fmtDate(p.period_start)} – {fmtDate(p.period_end)}</TableCell><TableCell>{fmtMoney(p.amount_due)}</TableCell><TableCell>{fmtMoney(p.amount_paid)}</TableCell><TableCell><StatusBadge status={Number(p.amount_paid) >= Number(p.amount_due) ? "paid" : "unpaid"} /></TableCell></TableRow>)}</TableBody></Table></TableWrap>
            <h3 className="font-semibold">Transactions</h3>
            <TableWrap><Table><TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Amount</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead></TableRow></TableHeader><TableBody>
              {!open.payments.length ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No transactions</TableCell></TableRow> : open.payments.map((p: any) => <TableRow key={p.id}><TableCell className="capitalize">{p.kind}</TableCell><TableCell>{fmtMoney(p.amount)}</TableCell><TableCell>{fmtDateTime(p.submitted_at)}</TableCell><TableCell><Link to="/app/payments/$id" params={{ id: p.id }}><StatusBadge status={p.status} /></Link></TableCell></TableRow>)}</TableBody></Table></TableWrap>
            <Link to="/app/students/$id" params={{ id: open.id }} className="text-sm text-primary">Open student profile →</Link>
          </div>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
