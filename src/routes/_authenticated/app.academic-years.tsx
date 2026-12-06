import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, TableWrap, Confirm, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DEPARTMENTS, deptLabel, sanitizeYearCode, YEAR_CODE_RE, type Department } from "@/lib/school";
import { useYears, useSubjects } from "@/lib/queries";
import { useMe, canDo } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";
import { deleteAcademicYear } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/app/academic-years")({
  staticData: { sitemap: false },
  head: () => portalHead("Academic years and subjects", "Manage class levels and department subjects at Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="academic_years"><Years /></RoleGate>,
});

function Years() {
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "academic_years", "edit");
  const canSubj = canDo(me, "teachers", "edit");
  const { data: years, isLoading } = useYears();
  const { data: subjects } = useSubjects();
  const [y, setY] = useState({ name: "", code: "", sort_order: "0" });
  const [sub, setSub] = useState({ name: "", department: "" as Department | "", academic_year_id: "any" });

  const addYear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!y.name.trim()) return toast.error("Enter a name");
    if (!YEAR_CODE_RE.test(y.code)) return toast.error("Code must be 1-3 letters or numbers, e.g. 25, A1 or ABC");
    const { error } = await supabase.from("academic_years").insert({ name: y.name.trim(), code_new: y.code, sort_order: Number(y.sort_order) || 0 });
    if (error) return toast.error(error.code === "23505" ? "A year with that name exists" : error.message);
    setY({ name: "", code: "", sort_order: "0" }); qc.invalidateQueries({ queryKey: ["academic-years"] }); toast.success("Academic year added");
  };
  const delYear = async (id: string) => {
    try {
      const result = await deleteAcademicYear({ data: { year_id: id, confirmed: true } });
      await qc.invalidateQueries();
      toast.success(`Year deleted with ${result.students_deleted} students and ${result.exams_deleted} exams`);
      if (result.cleanup_failed) toast.warning("Year records deleted, but some account or file cleanup needs retrying.");
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not delete the year"); }
  };
  const addSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sub.name.trim() || !sub.department) return toast.error("Enter subject name and department");
    const { error } = await supabase.from("subjects").insert({ name: sub.name.trim(), department: sub.department, academic_year_id: sub.academic_year_id === "any" ? null : sub.academic_year_id });
    if (error) return toast.error(error.code === "23505" ? "Subject already exists" : error.message);
    setSub({ ...sub, name: "" }); qc.invalidateQueries({ queryKey: ["subjects"] }); toast.success("Subject added");
  };
  const delSubject = async (id: string) => {
    const { error } = await supabase.from("subjects").delete().eq("id", id);
    if (error) return toast.error(error.code === "23503" ? "This subject has results and cannot be deleted" : error.message);
    qc.invalidateQueries({ queryKey: ["subjects"] });
  };

  if (isLoading) return <Loading />;
  return (
    <div className="space-y-8">
      <PageHeader title="Academic years & subjects" subtitle="Each academic year acts as the class level. Its code, up to 3 letters or numbers, is used in registration numbers." />
      <section className="grid gap-6 lg:grid-cols-3">
        {canEdit && <form onSubmit={addYear} className="card-surface space-y-3 p-5">
          <h2 className="font-semibold">Add academic year</h2>
          <div><Label>Name</Label><Input placeholder="e.g. Year 1 (2025)" value={y.name} onChange={(e) => setY({ ...y, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3"><div><Label>Code (up to 3 letters/numbers)</Label><Input maxLength={3} placeholder="25 or A1" value={y.code} onChange={(e) => setY({ ...y, code: sanitizeYearCode(e.target.value) })} /></div>
            <div><Label>Order</Label><Input type="number" value={y.sort_order} onChange={(e) => setY({ ...y, sort_order: e.target.value })} /></div></div>
          <Button className="w-full"><Plus className="h-4 w-4" />Add year</Button>
        </form>}
        <div className={canEdit ? "lg:col-span-2" : "lg:col-span-3"}>
          <TableWrap><Table><TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Code</TableHead><TableHead>Order</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>{!years?.length ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No academic years yet</TableCell></TableRow> : years.map((yr) => (
              <TableRow key={yr.id}><TableCell className="font-medium">{yr.name}</TableCell><TableCell className="font-mono">{yr.code_new}</TableCell><TableCell>{yr.sort_order}</TableCell>
                <TableCell className="text-right">{canEdit && <Confirm title={`Permanently delete ${yr.name} and all its contents?`} body="This deletes its students and sign-in accounts, photos, payments, forms, subjects, assignments and exams. Department exams covering this year are deleted for all their classes. This cannot be undone." destructive confirmLabel="Delete year and contents" onConfirm={() => delYear(yr.id)} trigger={<Button size="icon" variant="ghost" aria-label={`Delete ${yr.name}`}><Trash2 className="h-4 w-4" /></Button>} />}</TableCell></TableRow>))}</TableBody></Table></TableWrap>
        </div>
      </section>
      <section className="grid gap-6 lg:grid-cols-3">
        {canSubj && <form onSubmit={addSubject} className="card-surface space-y-3 p-5">
          <h2 className="font-semibold">Add subject</h2>
          <div><Label>Subject name</Label><Input value={sub.name} onChange={(e) => setSub({ ...sub, name: e.target.value })} /></div>
          <div><Label>Department</Label><Select value={sub.department} onValueChange={(v) => setSub({ ...sub, department: v as Department })}><SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger><SelectContent>{departmentOptions(me).map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}</SelectContent></Select></div>
          <div><Label>Academic year</Label><Select value={sub.academic_year_id} onValueChange={(v) => setSub({ ...sub, academic_year_id: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="any">All years in department</SelectItem>{(years ?? []).map((yr) => <SelectItem key={yr.id} value={yr.id}>{yr.name}</SelectItem>)}</SelectContent></Select></div>
          <Button className="w-full"><Plus className="h-4 w-4" />Add subject</Button>
        </form>}
        <div className={canSubj ? "lg:col-span-2" : "lg:col-span-3"}>
          <TableWrap><Table><TableHeader><TableRow><TableHead>Subject</TableHead><TableHead>Department</TableHead><TableHead>Year</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>{!subjects?.length ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No subjects yet</TableCell></TableRow> : subjects.map((s) => (
              <TableRow key={s.id}><TableCell className="font-medium">{s.name}</TableCell><TableCell>{deptLabel(s.department)}</TableCell><TableCell>{(s.academic_years as any)?.name ?? "All years"}</TableCell>
                <TableCell className="text-right">{canSubj && <Confirm title="Delete this subject?" destructive confirmLabel="Delete" onConfirm={() => delSubject(s.id)} trigger={<Button size="icon" variant="ghost" aria-label="Delete"><Trash2 className="h-4 w-4" /></Button>} />}</TableCell></TableRow>))}</TableBody></Table></TableWrap>
        </div>
      </section>
    </div>
  );
}
