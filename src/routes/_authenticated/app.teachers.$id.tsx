import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, StatusBadge, Confirm, TableWrap, errMsg, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DEPARTMENTS, deptLabel, fmtDate, type Department } from "@/lib/school";
import { setTeacherActive, resetUserPassword } from "@/lib/admin.functions";
import { useYears, useSubjects } from "@/lib/queries";
import { useMe, canDo } from "@/lib/me";
import { departmentOptions } from "@/lib/department-scope";

export const Route = createFileRoute("/_authenticated/app/teachers/$id")({
  staticData: { sitemap: false },
  head: () => portalHead("Teacher details", "Manage a teacher's department details and subject assignments at Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="teachers"><TeacherDetail /></RoleGate>,
});

function TeacherDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "teachers", "edit");
  const { data: t, isLoading, error } = useQuery({
    queryKey: ["teacher", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("teachers").select("*, teacher_departments(department), teacher_assignments(id, subject_id, academic_year_id, subjects(name, department), academic_years(name))").eq("id", id).single();
      if (error) throw error;
      return data as any;
    },
  });
  const { data: years } = useYears();
  const { data: subjects } = useSubjects();
  const [name, setName] = useState<string | null>(null);
  const [pw, setPw] = useState("");
  const [asg, setAsg] = useState({ subject_id: "", academic_year_id: "" });
  const [busy, setBusy] = useState(false);
  const refresh = () => { qc.invalidateQueries({ queryKey: ["teacher", id] }); qc.invalidateQueries({ queryKey: ["teachers"] }); };

  if (isLoading) return <Loading />;
  if (error || !t) return <ErrorState error={error ?? new Error("Teacher not found")} />;
  const depts: Department[] = t.teacher_departments.map((d: any) => d.department);

  const saveName = async () => {
    if (!name || name.trim().length < 3) return toast.error("Enter a valid name");
    const { error } = await supabase.from("teachers").update({ full_name: name.trim() }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Saved"); setName(null); refresh();
  };
  const toggleDept = async (d: Department) => {
    if (depts.includes(d)) {
      if (depts.length === 1) return toast.error("A teacher needs at least one department");
      const { error } = await supabase.from("teacher_departments").delete().eq("teacher_id", id).eq("department", d);
      if (error) return toast.error(error.message);
    } else {
      const { error } = await supabase.from("teacher_departments").insert({ teacher_id: id, department: d });
      if (error) return toast.error(error.message);
    }
    refresh();
  };
  const addAssignment = async () => {
    if (!asg.subject_id || !asg.academic_year_id) return toast.error("Choose a subject and academic year");
    const { error } = await supabase.from("teacher_assignments").insert({ teacher_id: id, ...asg });
    if (error) return toast.error(error.code === "23505" ? "Already assigned" : error.message);
    setAsg({ subject_id: "", academic_year_id: "" }); refresh(); toast.success("Assignment added");
  };
  const removeAssignment = async (aid: string) => {
    const { error } = await supabase.from("teacher_assignments").delete().eq("id", aid);
    if (error) return toast.error(error.message);
    refresh();
  };
  const toggleActive = async () => {
    setBusy(true);
    try { await setTeacherActive({ data: { teacher_id: id, active: !t.active } }); toast.success(t.active ? "Teacher deactivated — sign-in blocked" : "Teacher reactivated"); refresh(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const resetPw = async () => {
    if (pw.length < 8) return toast.error("Password must be at least 8 characters");
    try { await resetUserPassword({ data: { user_id: t.user_id, password: pw, kind: "teacher" } }); toast.success("Password reset"); setPw(""); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const subjOptions = (subjects ?? []).filter((s) => depts.includes(s.department as Department));

  return (
    <div className="space-y-6">
      <Link to="/app/teachers" search={{ dept: undefined }} className="text-sm text-primary">← Teachers</Link>
      <PageHeader title={t.full_name} subtitle={`${t.username} · ${t.email} · since ${fmtDate(t.created_at)}`}
        actions={<><StatusBadge status={t.active ? "active" : "suspended"} />
          {canDo(me, "teachers", "delete") && <Confirm title={t.active ? "Deactivate this teacher?" : "Reactivate this teacher?"} body={t.active ? "They will be signed out and unable to log in. Their records are kept." : undefined}
            destructive={t.active} confirmLabel={t.active ? "Deactivate" : "Reactivate"} onConfirm={toggleActive}
            trigger={<Button variant={t.active ? "destructive" : "default"} disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}{t.active ? "Deactivate" : "Reactivate"}</Button>} />}</>} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card-surface space-y-4 p-5">
          <h2 className="font-semibold">Details</h2>
          <div><Label>Full name</Label><div className="mt-1 flex gap-2"><Input disabled={!canEdit} value={name ?? t.full_name} onChange={(e) => setName(e.target.value)} />{name !== null && <Button onClick={saveName}>Save</Button>}</div></div>
          <div><Label>Departments</Label><div className="mt-2 flex flex-wrap gap-4">{departmentOptions(me).map((d) => (
            <label key={d.value} className="flex items-center gap-2 text-sm"><Checkbox disabled={!canEdit} checked={depts.includes(d.value)} onCheckedChange={() => toggleDept(d.value)} />{d.teacherCode} — {d.label}</label>))}</div></div>
          {canEdit && <div><Label>Reset password</Label><div className="mt-1 flex gap-2"><Input placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} /><Button variant="outline" onClick={resetPw}>Reset</Button></div></div>}
        </div>
        <div className="card-surface space-y-4 p-5">
          <h2 className="font-semibold">Subject assignments</h2>
          <p className="text-xs text-muted-foreground">The teacher can only enter marks for these subjects and academic years.</p>
          {canEdit && <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={asg.subject_id} onValueChange={(v) => setAsg({ ...asg, subject_id: v })}><SelectTrigger><SelectValue placeholder="Subject" /></SelectTrigger>
              <SelectContent>{subjOptions.map((s) => <SelectItem key={s.id} value={s.id}>{s.name} · {deptLabel(s.department)}{s.academic_years ? ` · ${(s.academic_years as any).name}` : ""}</SelectItem>)}</SelectContent></Select>
            <Select value={asg.academic_year_id} onValueChange={(v) => setAsg({ ...asg, academic_year_id: v })}><SelectTrigger><SelectValue placeholder="Academic year" /></SelectTrigger>
              <SelectContent>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id}>{y.name}</SelectItem>)}</SelectContent></Select>
            <Button onClick={addAssignment}><Plus className="h-4 w-4" />Assign</Button>
          </div>}
          {subjOptions.length === 0 && <p className="text-xs text-muted-foreground">No subjects exist for this teacher's departments yet. Add subjects on the Academic Years page.</p>}
          <TableWrap><Table><TableHeader><TableRow><TableHead>Subject</TableHead><TableHead>Department</TableHead><TableHead>Year</TableHead><TableHead /></TableRow></TableHeader>
            <TableBody>{t.teacher_assignments.length === 0 ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No assignments</TableCell></TableRow> :
              t.teacher_assignments.map((a: any) => (
                <TableRow key={a.id}><TableCell>{a.subjects?.name}</TableCell><TableCell>{deptLabel(a.subjects?.department)}</TableCell><TableCell>{a.academic_years?.name}</TableCell>
                  <TableCell className="text-right">{canEdit && <Button size="icon" variant="ghost" aria-label="Remove" onClick={() => removeAssignment(a.id)}><Trash2 className="h-4 w-4" /></Button>}</TableCell></TableRow>))}
            </TableBody></Table></TableWrap>
        </div>
      </div>
    </div>
  );
}
