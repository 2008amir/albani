import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, StatusBadge, Confirm, TableWrap } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDate, fmtDateTime, fmtMoney, studentName } from "@/lib/school";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/payments/$id")({
  staticData: { sitemap: false },
  component: () => <RoleGate roles={["admin", "headmaster"]}><PaymentDetail /></RoleGate>,
});

function PaymentDetail() {
  const { id } = Route.useParams();
  const router = useRouter();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const { data, isLoading, error } = useQuery({
    queryKey: ["payment", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("payments").select("*, students(*, academic_years(name)), payment_allocations(amount, fee_periods(period_start, period_end))").eq("id", id).single();
      if (error) throw error;
      const { data: signed } = await supabase.storage.from("payment-proofs").createSignedUrl(data.proof_path, 600);
      let verifier = null;
      if (data.verified_by) verifier = (await supabase.from("profiles").select("full_name, email").eq("id", data.verified_by).maybeSingle()).data;
      return { p: data as any, proof: signed?.signedUrl ?? null, verifier };
    },
  });
  if (isLoading) return <Loading />;
  if (error || !data) return <ErrorState error={error} />;
  const { p, proof, verifier } = data;
  const module = p.kind === "registration" ? "registration_fees" : "fees";
  const act = async (fn: "verify_payment" | "reject_payment") => {
    setBusy(true);
    const { error } = fn === "verify_payment" ? await supabase.rpc("verify_payment", { _payment: id }) : await supabase.rpc("reject_payment", { _payment: id, _note: note || "Payment not received" });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(fn === "verify_payment" ? "Payment verified" : "Marked as not received; student notified");
    qc.invalidateQueries({ queryKey: ["payment", id] }); qc.invalidateQueries({ queryKey: ["payments"] }); qc.invalidateQueries({ queryKey: ["fee-students"] });
  };
  const isPdf = p.proof_path.toLowerCase().endsWith(".pdf");
  return (
    <div className="space-y-6">
      <button onClick={() => router.history.back()} className="text-sm text-primary">← Back</button>
      <PageHeader title={`${p.kind === "registration" ? "Registration" : "School fee"} payment`} subtitle={`${studentName(p.students)} · ${p.students.reg_no}`} actions={<StatusBadge status={p.status} />} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface space-y-2 p-5 text-sm">
          {[["Student", studentName(p.students)], ["Registration no.", p.students.reg_no], ["Department", deptLabel(p.department)], ["Academic year", p.students.academic_years?.name], ["Amount", fmtMoney(p.amount)],
            ["Submitted", fmtDateTime(p.submitted_at)], ["Verification", p.status === "awaiting" ? "Awaiting" : `${p.status === "verified" ? "Verified" : "Not received"} on ${fmtDateTime(p.verified_at)}`],
            ["Checked by", verifier ? verifier.full_name || verifier.email : "—"], ...(p.note ? [["Note", p.note]] : [])].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-border pb-2"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v}</span></div>))}
          {p.status === "awaiting" && canDo(me, module, "verify") && (
            <div className="space-y-3 pt-3">
              <div className="flex flex-wrap gap-2">
                <Confirm title="Verify this payment?" body="The payment is confirmed and applied to the student's oldest outstanding balance." confirmLabel="Verify" onConfirm={() => act("verify_payment")} trigger={<Button disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Verify</Button>} />
                <Confirm title="Mark as not received?" body="The student is notified and can submit a new proof." destructive confirmLabel="Not received" onConfirm={() => act("reject_payment")} trigger={<Button variant="destructive" disabled={busy}>Not received</Button>} />
              </div>
              <Input placeholder="Optional note to student (for Not received)" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          )}
          {p.payment_allocations?.length > 0 && <>
            <h3 className="pt-3 font-semibold">Applied to periods</h3>
            <TableWrap><Table><TableHeader><TableRow><TableHead>Period</TableHead><TableHead>Amount</TableHead></TableRow></TableHeader><TableBody>
              {p.payment_allocations.map((a: any, i: number) => <TableRow key={i}><TableCell>{fmtDate(a.fee_periods?.period_start)} – {fmtDate(a.fee_periods?.period_end)}</TableCell><TableCell>{fmtMoney(a.amount)}</TableCell></TableRow>)}</TableBody></Table></TableWrap></>}
        </div>
        <div className="card-surface p-5">
          <h2 className="mb-3 font-semibold">Proof of payment</h2>
          {!proof ? <p className="text-sm text-muted-foreground">Proof could not be loaded.</p> : isPdf ? <a href={proof} target="_blank" rel="noreferrer" className="text-primary underline">Open PDF proof</a> :
            <a href={proof} target="_blank" rel="noreferrer"><img src={proof} alt="Payment proof" className="max-h-[520px] w-full rounded border border-border object-contain" /></a>}
          <p className="mt-2 text-xs text-muted-foreground">Private file. This link expires in 10 minutes.</p>
        </div>
      </div>
    </div>
  );
}
