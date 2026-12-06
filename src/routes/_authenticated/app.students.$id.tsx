import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, ErrorState, StatusBadge, Confirm, TableWrap, errMsg, portalHead } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { deptLabel, fmtDate, fmtDateTime, fmtMoney, studentName } from "@/lib/school";
import { setStudentStatus, resetUserPassword, deleteStudent } from "@/lib/admin.functions";
import { useYears } from "@/lib/queries";
import { useMe, canDo } from "@/lib/me";
import { formDocumentHtml, openFormDocument, type StudentForm } from "@/lib/student-form";
import { sanitizeRich } from "@/components/editor/RichContent";
import { Download } from "lucide-react";

export const Route = createFileRoute("/_authenticated/app/students/$id")({
  staticData: { sitemap: false },
  head: () => portalHead("Student record", "Review student profiles, class history and results at Albani Katsina."),
  component: () => <RoleGate roles={["admin", "headmaster"]} module="students"><StudentDetail /></RoleGate>,
});

function StudentDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const { data: me } = useMe();
  const canEdit = canDo(me, "students", "edit");
  const { data: years } = useYears();
  const { data: s, isLoading, error } = useQuery({
    queryKey: ["student", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("students").select("*, academic_years(name)").eq("id", id).single();
      if (error) throw error;
      return data as any;
    },
  });
  const { data: history } = useQuery({
    queryKey: ["student-history", id],
    queryFn: async () => {
      const [enr, res, pay] = await Promise.all([
        supabase.from("student_enrollments").select("*, academic_years(name)").eq("student_id", id).order("started_at"),
        supabase.from("results").select("*, academic_years(name), exams(name, exam_date, academic_years(name))").eq("student_id", id).order("published_at", { ascending: false }),
        supabase.from("payments").select("*").eq("student_id", id).order("submitted_at", { ascending: false }),
      ]);
      return { enr: enr.data ?? [], res: res.data ?? [], pay: pay.data ?? [] };
    },
  });
  const [edit, setEdit] = useState<any>(null);
  const [promote, setPromote] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const refresh = () => { qc.invalidateQueries({ queryKey: ["student", id] }); qc.invalidateQueries({ queryKey: ["student-history", id] }); qc.invalidateQueries({ queryKey: ["students"] }); };

  if (isLoading) return <Loading />;
  if (error || !s) return <ErrorState error={error ?? new Error("Not found")} />;

  const status = async (st: "active" | "suspended" | "graduated") => {
    setBusy(true);
    try { await setStudentStatus({ data: { student_id: id, status: st } }); toast.success(st === "suspended" ? "Student suspended — portal access revoked" : st === "graduated" ? "Student moved to Graduated" : "Student reactivated"); refresh(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const doDelete = async () => {
    setBusy(true);
    try { const r = await deleteStudent({ data: { student_id: id } }); toast.success(`Student deleted. ${r.reg_no} will go to the next new student.`); qc.invalidateQueries({ queryKey: ["students"] }); navigate({ to: "/app/students" }); }
    catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };
  const doPromote = async () => {
    if (!promote) return toast.error("Select an academic year");
    if (promote === s.academic_year_id) return toast.error("Student is already in that academic year");
    const { error } = await supabase.rpc("promote_student", { _student: id, _year: promote });
    if (error) return toast.error(error.message);
    toast.success("Student promoted. Registration number unchanged."); setPromote(""); refresh();
  };
  const saveEdit = async () => {
    if (!edit.first_name?.trim() || !edit.second_name?.trim()) return toast.error("First and second name are required");
    const { error } = await supabase.from("students").update({ first_name: edit.first_name.trim(), second_name: edit.second_name.trim(), other_name: edit.other_name?.trim() || null, phone: edit.phone?.trim() || null }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Saved"); setEdit(null); refresh();
  };
  const resetPw = async () => {
    if (pw.length < 8) return toast.error("At least 8 characters");
    try { await resetUserPassword({ data: { user_id: s.user_id, password: pw, kind: "student" } }); toast.success("Password reset; student must change it at next sign-in"); setPw(""); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-6">
      <Link to={s.status === "graduated" ? "/app/graduated" : "/app/students"} search={{ dept: undefined } as any} className="text-sm text-primary">← Back</Link>
      <PageHeader title={studentName(s)} subtitle={`${s.reg_no} · ${deptLabel(s.department)} · ${s.academic_years?.name}`}
        actions={<>
          <StatusBadge status={s.status} />
          {canEdit && s.status !== "graduated" && <>
            <Button variant="outline" onClick={() => setEdit({ ...s })}>Edit</Button>
            {s.status === "active"
              ? <Confirm title="Suspend this student?" body="Their sessions are revoked immediately and they cannot sign in. Records are kept." destructive confirmLabel="Suspend" onConfirm={() => status("suspended")} trigger={<Button variant="destructive" disabled={busy}>Suspension</Button>} />
              : <Confirm title="Reactivate this student?" confirmLabel="Reactivate" onConfirm={() => status("active")} trigger={<Button disabled={busy}>Reactivate</Button>} />}
            <Confirm title="Mark as finished (graduated)?" body="The student moves to Graduated Students and loses portal access. All history is preserved. This cannot be undone." confirmLabel="Mark finished" onConfirm={() => status("graduated")} trigger={<Button variant="secondary" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Finished</Button>} />
          </>}
          {canDo(me, "students", "delete") && <Confirm title="Delete this student?" body={`This permanently removes ${studentName(s)}, their sign-in account, fees, payments, results and profile form. Registration number ${s.reg_no} will be given to the next new student in this department and year. This cannot be undone.`} destructive confirmLabel="Delete student" onConfirm={doDelete} trigger={<Button variant="destructive" disabled={busy}>Delete student</Button>} />}
        </>} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card-surface space-y-3 p-5 text-sm">
          <h2 className="font-semibold">Profile</h2>
          {[["Registration no.", s.reg_no], ["Department", deptLabel(s.department)], ["Academic year", s.academic_years?.name], ["Phone", s.phone || "—"], ["Registered", fmtDate(s.enrolled_at)], ["Registration fee", s.registration_verified ? "Verified" : "Not verified"], ...(s.graduated_at ? [["Graduated", fmtDate(s.graduated_at)]] : [])].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-border pb-2"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{v}</span></div>))}
          {canEdit && s.status !== "graduated" && <div className="pt-2"><Label>Reset password</Label><div className="mt-1 flex gap-2"><Input value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password" /><Button variant="outline" onClick={resetPw}>Reset</Button></div></div>}
        </div>
        <div className="card-surface space-y-3 p-5 lg:col-span-2">
          <h2 className="font-semibold">Promote</h2>
          {canEdit && s.status === "active" ? (
            <div className="flex flex-col gap-2 sm:flex-row">
              <Select value={promote} onValueChange={setPromote}><SelectTrigger className="sm:w-64"><SelectValue placeholder="Select academic year" /></SelectTrigger>
                <SelectContent>{(years ?? []).map((y) => <SelectItem key={y.id} value={y.id} disabled={y.id === s.academic_year_id}>{y.name}</SelectItem>)}</SelectContent></Select>
              <Confirm title="Promote student?" body={`Registration number ${s.reg_no} stays the same. Results and payments are preserved.`} confirmLabel="Promote" onConfirm={doPromote} trigger={<Button disabled={!promote}>Promote</Button>} />
            </div>
          ) : <p className="text-sm text-muted-foreground">Only active students can be promoted.</p>}
          <h3 className="pt-3 text-sm font-semibold">Enrolment history</h3>
          <ul className="space-y-1 text-sm">{(history?.enr ?? []).map((e: any) => <li key={e.id} className="flex justify-between"><span>{e.academic_years?.name}</span><span className="text-muted-foreground">{fmtDate(e.started_at)} – {e.ended_at ? fmtDate(e.ended_at) : "present"}</span></li>)}</ul>
        </div>
      </div>
      <ProfileForm studentId={id} regNo={s.reg_no} department={deptLabel(s.department)} />
      <div className="grid gap-6 lg:grid-cols-2">
        <div><h2 className="mb-3 font-semibold">Published results</h2>
          <TableWrap><Table><TableHeader><TableRow><TableHead>Exam</TableHead><TableHead>Year</TableHead><TableHead>Total</TableHead><TableHead>Position</TableHead></TableRow></TableHeader>
            <TableBody>{!history?.res.length ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No published results</TableCell></TableRow> : history.res.map((r: any) => (
              <TableRow key={r.id}><TableCell><Link to="/app/results/$examId" params={{ examId: r.exam_id }} className="hover:text-primary">{r.exams?.name}</Link></TableCell><TableCell>{r.academic_years?.name ?? r.exams?.academic_years?.name}</TableCell><TableCell>{Number(r.total)}</TableCell><TableCell>{r.position}</TableCell></TableRow>))}</TableBody></Table></TableWrap></div>
        <div><h2 className="mb-3 font-semibold">Payments</h2>
          <TableWrap><Table><TableHeader><TableRow><TableHead>Type</TableHead><TableHead>Amount</TableHead><TableHead>Submitted</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
            <TableBody>{!history?.pay.length ? <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No payments</TableCell></TableRow> : history.pay.map((p: any) => (
              <TableRow key={p.id}><TableCell className="capitalize">{p.kind}</TableCell><TableCell>{fmtMoney(p.amount)}</TableCell><TableCell>{fmtDateTime(p.submitted_at)}</TableCell><TableCell><StatusBadge status={p.status} /></TableCell></TableRow>))}</TableBody></Table></TableWrap></div>
      </div>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent><DialogHeader><DialogTitle>Edit student</DialogTitle></DialogHeader>
          {edit && <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2"><div><Label>First name</Label><Input value={edit.first_name} onChange={(e) => setEdit({ ...edit, first_name: e.target.value })} /></div><div><Label>Second name</Label><Input value={edit.second_name} onChange={(e) => setEdit({ ...edit, second_name: e.target.value })} /></div></div>
            <div><Label>Other name</Label><Input value={edit.other_name ?? ""} onChange={(e) => setEdit({ ...edit, other_name: e.target.value })} /></div>
            <div><Label>Phone</Label><Input value={edit.phone ?? ""} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} /></div>
            <p className="text-xs text-muted-foreground">Registration number and department cannot be changed.</p>
          </div>}
          <DialogFooter><Button onClick={saveEdit}>Save</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProfileForm({ studentId, regNo, department }: { studentId: string; regNo: string; department: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["student-form", studentId],
    queryFn: async () => {
      const [form, rules] = await Promise.all([
        supabase.from("student_forms").select("*").eq("student_id", studentId).maybeSingle(),
        supabase.from("site_pages").select("content_html").eq("slug", "school-rules").maybeSingle(),
      ]);
      return { form: form.data as StudentForm | null, rules: rules.data?.content_html ?? "" };
    },
  });
  const f = data?.form;
  const rows: [string, unknown][] = f ? [
    ["First name", f.first_name], ["Second name", f.second_name], ["Other name", f.other_name], ["Date of birth", fmtDate(f.date_of_birth)], ["Phone", f.phone], ["Email", f.email],
    ["Parent/guardian", f.guardian_name], ["Guardian phone", f.guardian_phone], ["Relationship", f.guardian_relationship], ["Guardian address", f.guardian_address],
    ["Address line 1", f.address_line1], ["Address line 2", f.address_line2], ["Address line 3", f.address_line3],
    ["Parent undertaking", `${f.parent_undertaking_name} — ${f.parent_accepted ? "accepted" : "not accepted"}`], ["Student undertaking", `${f.student_undertaking_name} — ${f.student_accepted ? "accepted" : "not accepted"}`],
    ["Last updated", fmtDateTime(f.updated_at)],
  ] : [];
  const download = () => {
    if (!f || !data) return;
    if (!openFormDocument(formDocumentHtml(f, { reg_no: regNo, department, rulesHtml: sanitizeRich(data.rules) }))) toast.error("Allow pop-ups to download the form");
  };
  return (
    <div className="card-surface space-y-3 p-5 text-sm">
      <h2 className="font-semibold">Profile form</h2>
      {isLoading ? <Loading /> : !f ? <p className="text-muted-foreground">This student has not filled in the profile form yet.</p> : <>
        <div className="grid gap-x-6 sm:grid-cols-2">{rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-border py-2"><span className="text-muted-foreground">{k}</span><span className="text-right font-medium">{(v as string) || "—"}</span></div>))}</div>
        <Button onClick={download}><Download className="h-4 w-4" />Download form documents</Button>
      </>}
    </div>
  );
}
