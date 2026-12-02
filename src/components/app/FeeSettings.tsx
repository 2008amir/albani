import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Loading, ErrorState } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deptLabel, fmtDateTime, type Department } from "@/lib/school";
import { departmentOptions } from "@/lib/department-scope";
import { useMe, canDo } from "@/lib/me";

export function FeeConfigs() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "fees", "edit");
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
      {(["school"] as const).map((kind) => (
        <div key={kind}>
          <h2 className="mb-3 font-semibold">School fee</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {(data ?? []).filter((c) => c.kind === kind && departmentOptions(me).some((d) => d.value === c.department)).map((c) => {
              const e = edits[c.id] ?? { amount: String(c.amount), duration_days: String(c.duration_days) };
              return (
                <div key={c.id} className="card-surface space-y-3 p-5">
                  <p className="text-xs font-semibold uppercase tracking-widest text-gold">{deptLabel(c.department)}</p>
                  <div><Label>Amount (₦)</Label><Input disabled={!canEdit} type="number" min={0} step="0.01" value={e.amount} onChange={(ev) => setEdits({ ...edits, [c.id]: { ...e, amount: ev.target.value } })} /></div>
                  <div><Label>Billing cycle (days)</Label><Input disabled={!canEdit} type="number" min={1} value={e.duration_days} onChange={(ev) => setEdits({ ...edits, [c.id]: { ...e, duration_days: ev.target.value } })} /></div>
                  <p className="text-xs text-muted-foreground">Updated {fmtDateTime(c.updated_at)}</p>
                  {canEdit && <Button className="w-full" disabled={!edits[c.id]} onClick={() => save(c)}>Save</Button>}
                </div>
              );
            })}
          </div>
        </div>
      ))}
      <p className="text-xs text-muted-foreground">A new student pays nothing at enrolment. The first school fee falls due one billing cycle after the enrolment date, then repeats every cycle.</p>
    </div>
  );
}

export function AccountDetails() {
  const { data: me } = useMe();
  return <div className="grid items-start gap-4 md:grid-cols-3">{departmentOptions(me).map((d) => <DepartmentAccount key={d.value} department={d.value} />)}</div>;
}

function DepartmentAccount({ department }: { department: Department }) {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "fees", "edit");
  const { data, isLoading, error } = useQuery({ queryKey: ["payment-account", department], queryFn: async () => {
    const { data, error } = await supabase.from("payment_accounts").select("*").eq("department", department).single();
    if (error) throw error;
    return data;
  } });
  const [f, setF] = useState({ bank_name: "", account_name: "", account_number: "" });
  useEffect(() => { if (data) setF({ bank_name: data.bank_name, account_name: data.account_name, account_number: data.account_number }); }, [data]);
  if (isLoading) return <Loading />;
  if (error) return <ErrorState error={error} />;
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.bank_name.trim() || !f.account_name.trim() || !/^\d{6,20}$/.test(f.account_number.trim())) return toast.error("Enter bank, account name and a numeric account number");
    const { error } = await supabase.from("payment_accounts").update({ ...f, updated_at: new Date().toISOString() }).eq("department", department).select("id").single();
    if (error) return toast.error(error.message);
    toast.success(`${deptLabel(department)} payment details saved`); qc.invalidateQueries({ queryKey: ["payment-account", department] });
  };
  return (
    <form aria-label={`${deptLabel(department)} payment details`} onSubmit={save} className="card-surface min-w-0 space-y-4 p-5">
      <h2 className="font-semibold text-primary">{deptLabel(department)}</h2>
      <div><Label>Bank name</Label><Input disabled={!canEdit} value={f.bank_name} onChange={(e) => setF({ ...f, bank_name: e.target.value })} /></div>
      <div><Label>Account name</Label><Input disabled={!canEdit} value={f.account_name} onChange={(e) => setF({ ...f, account_name: e.target.value })} /></div>
      <div><Label>Account number</Label><Input disabled={!canEdit} value={f.account_number} onChange={(e) => setF({ ...f, account_number: e.target.value })} /></div>
      {data?.updated_at && <p className="text-xs text-muted-foreground">Last updated {fmtDateTime(data.updated_at)}</p>}
      {canEdit && <Button>Save changes</Button>}
    </form>
  );
}
