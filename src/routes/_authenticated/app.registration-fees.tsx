import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading } from "@/components/app/bits";
import { PaymentsTable } from "@/components/app/Payments";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deptLabel, fmtDateTime } from "@/lib/school";
import { useMe, canDo } from "@/lib/me";

export const Route = createFileRoute("/_authenticated/app/registration-fees")({
  component: () => <RoleGate roles={["admin", "headmaster"]} module="registration_fees"><RegFees /></RoleGate>,
});

function RegFees() {
  return (
    <div>
      <PageHeader title="Registration fees" subtitle="Verify submissions, configure fees and bank details" />
      <Tabs defaultValue="awaiting">
        <TabsList className="mb-4"><TabsTrigger value="paid">Paid</TabsTrigger><TabsTrigger value="awaiting">Awaiting</TabsTrigger><TabsTrigger value="not">Not received</TabsTrigger><TabsTrigger value="fees">Fees</TabsTrigger><TabsTrigger value="details">Payment details</TabsTrigger></TabsList>
        <TabsContent value="paid"><PaymentsTable kind="registration" status="verified" /></TabsContent>
        <TabsContent value="awaiting"><PaymentsTable kind="registration" status="awaiting" /></TabsContent>
        <TabsContent value="not"><PaymentsTable kind="registration" status="not_received" /></TabsContent>
        <TabsContent value="fees"><FeeConfigs /></TabsContent>
        <TabsContent value="details"><AccountDetails /></TabsContent>
      </Tabs>
    </div>
  );
}

function FeeConfigs() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "registration_fees", "edit");
  const { data, isLoading } = useQuery({ queryKey: ["fee-configs"], queryFn: async () => (await supabase.from("fee_configs").select("*").order("department")).data ?? [] });
  const [edits, setEdits] = useState<Record<string, { amount: string; duration_days: string }>>({});
  if (isLoading) return <Loading />;
  const save = async (c: any) => {
    const e = edits[c.id]; if (!e) return;
    const amount = Number(e.amount), days = Number(e.duration_days);
    if (!(amount >= 0) || !Number.isFinite(amount)) return toast.error("Enter a valid amount");
    if (!Number.isInteger(days) || days < 1) return toast.error("Duration must be a whole number of days");
    const { error } = await supabase.from("fee_configs").update({ amount, duration_days: days, updated_at: new Date().toISOString() }).eq("id", c.id);
    if (error) return toast.error(error.message);
    toast.success("Saved"); setEdits((x) => { const n = { ...x }; delete n[c.id]; return n; }); qc.invalidateQueries({ queryKey: ["fee-configs"] });
  };
  return (
    <div className="space-y-6">
      {(["registration", "school"] as const).map((kind) => (
        <div key={kind}>
          <h2 className="mb-3 font-semibold">{kind === "registration" ? "Registration fee (one-off)" : "School fee (recurring)"}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {(data ?? []).filter((c) => c.kind === kind).map((c) => {
              const e = edits[c.id] ?? { amount: String(c.amount), duration_days: String(c.duration_days) };
              return (
                <div key={c.id} className="card-surface space-y-3 p-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-gold">{deptLabel(c.department)}</p>
                  <div><Label>Amount (₦)</Label><Input disabled={!canEdit} type="number" min={0} step="0.01" value={e.amount} onChange={(ev) => setEdits({ ...edits, [c.id]: { ...e, amount: ev.target.value } })} /></div>
                  <div><Label>{kind === "registration" ? "Payment window (days)" : "Billing cycle (days)"}</Label><Input disabled={!canEdit} type="number" min={1} value={e.duration_days} onChange={(ev) => setEdits({ ...edits, [c.id]: { ...e, duration_days: ev.target.value } })} /></div>
                  <p className="text-xs text-muted-foreground">Updated {fmtDateTime(c.updated_at)}</p>
                  {canEdit && <Button className="w-full" disabled={!edits[c.id]} onClick={() => save(c)}>Save</Button>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">School fee periods start from each student's registration date and repeat every billing cycle. Registration fee is due within the payment window from registration.</p>
    </div>
  );
}

function AccountDetails() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "registration_fees", "edit");
  const { data, isLoading } = useQuery({ queryKey: ["payment-account"], queryFn: async () => (await supabase.from("payment_accounts").select("*").eq("id", 1).single()).data });
  const [f, setF] = useState({ bank_name: "", account_name: "", account_number: "" });
  useEffect(() => { if (data) setF({ bank_name: data.bank_name, account_name: data.account_name, account_number: data.account_number }); }, [data]);
  if (isLoading) return <Loading />;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.bank_name.trim() || !f.account_name.trim() || !/^\d{6,20}$/.test(f.account_number.trim())) return toast.error("Enter bank, account name and a numeric account number");
    const { error } = await supabase.from("payment_accounts").update({ ...f, updated_at: new Date().toISOString() }).eq("id", 1);
    if (error) return toast.error(error.message);
    toast.success("Payment details saved"); qc.invalidateQueries({ queryKey: ["payment-account"] });
  };
  return (
    <form onSubmit={save} className="card-surface max-w-lg space-y-4 p-5">
      <div><Label>Bank name</Label><Input disabled={!canEdit} value={f.bank_name} onChange={(e) => setF({ ...f, bank_name: e.target.value })} /></div>
      <div><Label>Account name</Label><Input disabled={!canEdit} value={f.account_name} onChange={(e) => setF({ ...f, account_name: e.target.value })} /></div>
      <div><Label>Account number</Label><Input disabled={!canEdit} value={f.account_number} onChange={(e) => setF({ ...f, account_number: e.target.value })} /></div>
      {data?.updated_at && <p className="text-xs text-muted-foreground">Last updated {fmtDateTime(data.updated_at)}</p>}
      {canEdit && <Button>Save changes</Button>}
    </form>
  );
}
