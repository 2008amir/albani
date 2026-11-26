import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Copy, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, TableWrap, StatusBadge } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDate, fmtDateTime, fmtMoney } from "@/lib/school";
import { summarize } from "@/lib/fees";
import { useMe } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/student/fees")({
  component: () => <RoleGate roles={["student"]}><MyFees /></RoleGate>,
});

type Kind = "registration" | "school";

function MyFees() {
  const { data: me } = useMe();
  const s = me!.student;
  const [pay, setPay] = useState<null | { kind: Kind; amount: number }>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["my-fees", s.id],
    queryFn: async () => {
      await supabase.rpc("refresh_my_fees");
      const [periods, payments, configs, student] = await Promise.all([
        supabase.from("fee_periods").select("*").eq("student_id", s.id).order("period_start"),
        supabase.from("payments").select("*, payment_allocations(amount, fee_periods(period_start, period_end))").eq("student_id", s.id).order("submitted_at", { ascending: false }),
        supabase.from("fee_configs").select("*").eq("department", s.department),
        supabase.from("students").select("registration_verified, enrolled_at").eq("id", s.id).single(),
      ]);
      return { periods: periods.data ?? [], payments: payments.data ?? [], configs: configs.data ?? [], student: student.data! };
    },
  });
  if (isLoading || !data) return <Loading />;
  const sum = summarize(data.periods);
  const reg = data.configs.find((c) => c.kind === "registration");
  const school = data.configs.find((c) => c.kind === "school");
  const statusOf = (kind: Kind) => {
    const latest = data.payments.find((p) => p.kind === kind);
    if (latest?.status === "awaiting") return "awaiting";
    if (kind === "registration") {
      if (data.student.registration_verified) return "verified";
      if (!reg || Number(reg.amount) <= 0) return "not_due";
      return latest?.status === "not_received" ? "not_received" : "due";
    }
    if (sum.outstanding > 0) return latest?.status === "not_received" ? "not_received" : sum.overdue ? "overdue" : "due";
    return latest?.status === "verified" ? "verified" : "not_due";
  };
  const regDeadline = reg ? new Date(new Date(data.student.enrolled_at).getTime() + reg.duration_days * 86400000) : null;
  const regDays = regDeadline ? Math.ceil((regDeadline.getTime() - Date.now()) / 86400000) : null;

  const Card = ({ kind, title, due, paid, outstanding, next, days }: any) => {
    const st = statusOf(kind);
    const canPay = ["due", "overdue", "not_received"].includes(st) && outstanding > 0;
    return (
      <div className="card-surface p-5">
        <div className="flex items-start justify-between"><h2 className="font-semibold">{title}</h2><StatusBadge status={st} /></div>
        <div className="mt-4 grid grid-cols-3 gap-3 text-sm">
          <div><p className="text-muted-foreground">Amount due</p><p className="font-serif text-xl font-semibold">{fmtMoney(due)}</p></div>
          <div><p className="text-muted-foreground">Paid</p><p className="font-serif text-xl font-semibold">{fmtMoney(paid)}</p></div>
          <div><p className="text-muted-foreground">Outstanding</p><p className="font-serif text-xl font-semibold">{fmtMoney(outstanding)}</p></div>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">{next ? <>Next due: <strong className="text-foreground">{fmtDate(next)}</strong> · {days! >= 0 ? `${days} day${days === 1 ? "" : "s"} remaining` : `${Math.abs(days!)} days overdue`}</> : "No payment scheduled"}</p>
        {canPay && <Button className="mt-4" onClick={() => setPay({ kind, amount: outstanding })}>Pay</Button>}
        {st === "awaiting" && <p className="mt-4 text-sm text-warning-foreground">Your payment proof is awaiting verification by the school.</p>}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Fees & registration" subtitle={`${deptLabel(s.department)} department`} />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card kind="registration" title="Registration fee" due={Number(reg?.amount ?? 0)} paid={data.student.registration_verified ? Number(reg?.amount ?? 0) : 0}
          outstanding={data.student.registration_verified ? 0 : Number(reg?.amount ?? 0)} next={data.student.registration_verified ? null : regDeadline?.toISOString()} days={regDays} />
        <Card kind="school" title={`School fee${school ? ` (every ${school.duration_days} days)` : ""}`} due={sum.totalDue} paid={sum.totalPaid} outstanding={sum.outstanding} next={sum.nextDue} days={sum.remainingDays} />
      </div>
      <div>
        <h2 className="mb-3 font-semibold">Payment history</h2>
        <TableWrap><Table><TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Type</TableHead><TableHead>Amount</TableHead><TableHead>Department</TableHead><TableHead>Period</TableHead><TableHead>Status</TableHead><TableHead>Verified</TableHead><TableHead>Proof</TableHead></TableRow></TableHeader>
          <TableBody>{!data.payments.length ? <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground">No payments yet</TableCell></TableRow> : data.payments.map((p: any) => (
            <TableRow key={p.id}><TableCell className="whitespace-nowrap">{fmtDateTime(p.submitted_at)}</TableCell><TableCell className="capitalize">{p.kind}</TableCell><TableCell>{fmtMoney(p.amount)}</TableCell><TableCell>{deptLabel(p.department)}</TableCell>
              <TableCell className="text-xs">{p.payment_allocations?.length ? p.payment_allocations.map((a: any) => `${fmtDate(a.fee_periods?.period_start)}–${fmtDate(a.fee_periods?.period_end)}`).join(", ") : p.kind === "registration" ? "Registration" : "—"}</TableCell>
              <TableCell><StatusBadge status={p.status} /></TableCell><TableCell className="whitespace-nowrap text-xs">{fmtDateTime(p.verified_at)}</TableCell>
              <TableCell><ProofLink path={p.proof_path} /></TableCell></TableRow>))}</TableBody></Table></TableWrap>
      </div>
      {pay && <PayDialog student={s} kind={pay.kind} amount={pay.amount} onClose={() => setPay(null)} />}
    </div>
  );
}

function ProofLink({ path }: { path: string }) {
  const open = async () => {
    const { data, error } = await supabase.storage.from("payment-proofs").createSignedUrl(path, 300);
    if (error || !data) return toast.error("Could not open proof");
    window.open(data.signedUrl, "_blank", "noopener");
  };
  return <button onClick={open} className="text-xs text-primary hover:underline">View</button>;
}

function PayDialog({ student, kind, amount, onClose }: { student: any; kind: Kind; amount: number; onClose: () => void }) {
  const qc = useQueryClient();
  const ref = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [amt, setAmt] = useState(String(amount));
  const [busy, setBusy] = useState(false);
  const { data: acct, isLoading } = useQuery({ queryKey: ["payment-account"], queryFn: async () => (await supabase.from("payment_accounts").select("*").eq("id", 1).single()).data });
  const configured = acct && acct.bank_name && acct.account_number;
  const submit = async () => {
    const n = Number(amt);
    if (!(n > 0)) return toast.error("Enter the amount you paid");
    if (kind === "registration" && Math.round(n * 100) !== Math.round(amount * 100)) return toast.error(`Registration fee is ${fmtMoney(amount)}`);
    if (!file) return toast.error("Upload your proof of payment");
    if (!/^(image\/.*|application\/pdf)$/.test(file.type)) return toast.error("Proof must be an image or PDF");
    if (file.size > 10 * 1024 * 1024) return toast.error("Proof must be 10MB or smaller");
    setBusy(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${student.id}/${crypto.randomUUID()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("payment-proofs").upload(path, file, { contentType: file.type });
    if (upErr) { setBusy(false); return toast.error(upErr.message); }
    const { error } = await supabase.from("payments").insert({ student_id: student.id, kind, amount: n, proof_path: path, department: student.department });
    setBusy(false);
    if (error) return toast.error(error.code === "23505" ? "You already have a payment awaiting verification" : error.message);
    toast.success("Payment submitted — awaiting verification");
    qc.invalidateQueries({ queryKey: ["my-fees", student.id] });
    onClose();
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent><DialogHeader><DialogTitle>{kind === "registration" ? "Pay registration fee" : "Pay school fee"}</DialogTitle></DialogHeader>
        {isLoading ? <Loading /> : !configured ? <p className="text-sm text-destructive">The school has not set up its bank account details yet. Please contact the office.</p> : (
          <div className="space-y-4">
            <div className="rounded border border-border bg-secondary/50 p-4 text-sm">
              <p className="text-muted-foreground">Transfer to</p>
              <p className="mt-1 font-semibold">{acct.account_name}</p><p>{acct.bank_name}</p>
              <div className="mt-2 flex items-center gap-2"><span className="font-mono text-lg">{acct.account_number}</span>
                <Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(acct.account_number); toast.success("Account number copied"); }}><Copy className="h-3.5 w-3.5" />Copy</Button></div>
            </div>
            <div><Label>Amount paid (₦)</Label><Input type="number" min={0} step="0.01" value={amt} disabled={kind === "registration"} onChange={(e) => setAmt(e.target.value)} />{kind === "school" && <p className="mt-1 text-xs text-muted-foreground">Applied to your oldest unpaid period first once verified.</p>}</div>
            <div><Label>Proof of payment</Label><div className="mt-1 flex items-center gap-3"><Button type="button" variant="outline" onClick={() => ref.current?.click()}><Upload className="h-4 w-4" />Choose file</Button><span className="truncate text-sm text-muted-foreground">{file?.name ?? "Image or PDF, max 10MB"}</span></div>
              <input ref={ref} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
          </div>
        )}
        <DialogFooter><Button disabled={!configured || busy} onClick={submit}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Submit payment</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
