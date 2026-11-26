import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading } from "@/components/app/bits";
import { RichContent } from "@/components/editor/RichContent";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useMe } from "@/lib/me";
import { RELATIONSHIPS, parentUndertaking, studentFormSchema, studentUndertaking } from "@/lib/student-form";

export const Route = createFileRoute("/_authenticated/app/student/profile")({
  component: () => <RoleGate roles={["student"]}><Profile /></RoleGate>,
});

type F = Record<string, any>;

function Profile() {
  const { data: me } = useMe();
  const s = me!.student;
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["my-form", s.id],
    queryFn: async () => {
      const [form, rules] = await Promise.all([
        supabase.from("student_forms").select("*").eq("student_id", s.id).maybeSingle(),
        supabase.from("site_pages").select("content_html").eq("slug", "school-rules").maybeSingle(),
      ]);
      return { form: form.data, rules: rules.data?.content_html ?? "" };
    },
  });
  const [f, setF] = useState<F | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!data || f) return;
    setF(data.form ?? {
      first_name: s.first_name, second_name: s.second_name, other_name: s.other_name ?? "", date_of_birth: "", phone: s.phone ?? "", email: "",
      guardian_name: "", guardian_phone: "", guardian_relationship: "", guardian_address: "", address_line1: "", address_line2: "", address_line3: "",
      parent_undertaking_name: "", parent_accepted: false, student_undertaking_name: "", student_accepted: false,
    });
  }, [data, f, s]);
  if (isLoading || !f) return <Loading />;

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const studentFull = [f.first_name, f.second_name, f.other_name].filter(Boolean).join(" ");
  const field = (k: string, label: string, opts: { optional?: boolean; type?: string } = {}) => (
    <div><Label htmlFor={k}>{label}{opts.optional ? " (optional)" : " *"}</Label><Input id={k} type={opts.type ?? "text"} value={f[k] ?? ""} onChange={set(k)} /></div>
  );
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === null ? "" : v]));
    const r = studentFormSchema.safeParse(clean);
    if (!r.success) return toast.error(r.error.issues[0]?.message ?? "Fill all required fields");
    setBusy(true);
    const { error } = await supabase.from("student_forms").upsert({ student_id: s.id, ...r.data });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    qc.invalidateQueries({ queryKey: ["my-form", s.id] });
    qc.invalidateQueries({ queryKey: ["my-form-done", s.id] });
  };

  return (
    <form onSubmit={save} className="mx-auto max-w-3xl space-y-6">
      <PageHeader title="My profile" subtitle="Fill in every field marked * and accept both undertakings, then press Update." />
      <section className="card-surface space-y-4 p-5">
        <h2 className="font-semibold">Personal information</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("first_name", "First name")}{field("second_name", "Second name")}
          {field("other_name", "Other name", { optional: true })}{field("date_of_birth", "Date of birth", { type: "date" })}
          {field("phone", "Phone number", { type: "tel" })}{field("email", "Email address", { optional: true, type: "email" })}
        </div>
      </section>
      <section className="card-surface space-y-4 p-5">
        <h2 className="font-semibold">Parent or guardian</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("guardian_name", "Name")}{field("guardian_phone", "Phone number", { type: "tel" })}
          <div><Label>Relationship *</Label>
            <Select value={f.guardian_relationship || ""} onValueChange={(v) => setF({ ...f, guardian_relationship: v })}>
              <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
              <SelectContent>{RELATIONSHIPS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select></div>
          {field("guardian_address", "Address")}
        </div>
      </section>
      <section className="card-surface space-y-4 p-5">
        <h2 className="font-semibold">Address</h2>
        {field("address_line1", "Address line 1")}{field("address_line2", "Address line 2", { optional: true })}{field("address_line3", "Address line 3", { optional: true })}
      </section>
      <section className="card-surface space-y-3 p-5">
        <h2 className="font-semibold">School rules</h2>
        {data?.rules ? <RichContent html={data.rules} id="school-rules" /> : <p className="text-sm text-muted-foreground">No rules published yet.</p>}
      </section>
      <section className="card-surface space-y-4 p-5">
        <h2 className="font-semibold">Parent undertaking</h2>
        {field("parent_undertaking_name", "Parent/guardian full name")}
        <p className="text-sm leading-relaxed">{parentUndertaking(f.parent_undertaking_name, studentFull)}</p>
        <label className="flex items-center gap-2 text-sm font-medium"><Checkbox checked={!!f.parent_accepted} onCheckedChange={(v) => setF({ ...f, parent_accepted: v === true })} />I accept this undertaking *</label>
        <hr className="border-border" />
        <h2 className="font-semibold">Student undertaking</h2>
        {field("student_undertaking_name", "Student full name")}
        <p className="text-sm leading-relaxed">{studentUndertaking(f.student_undertaking_name)}</p>
        <label className="flex items-center gap-2 text-sm font-medium"><Checkbox checked={!!f.student_accepted} onCheckedChange={(v) => setF({ ...f, student_accepted: v === true })} />I accept this undertaking *</label>
      </section>
      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Update</Button>
    </form>
  );
}
