import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useRef, useState, type ReactNode } from "react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, portalHead } from "@/components/app/bits";
import { RichContent } from "@/components/editor/RichContent";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { SCHOOL_NAME, SCHOOL_NAME_AR, deptLabel, fmtDate } from "@/lib/school";
import { parentPrefix, studentPrefix, undertakingHtml } from "@/lib/student-form";
import { exportNodesToPdf, exportIdCardA4, A4_MM } from "@/lib/pdf-export";
import { assetUrl } from "@/lib/asset-url";
import schoolLogo from "@/assets/school-logo.png.asset.json";
import { useMe } from "@/lib/me";
import { CARD_W, CARD_H, IdCardBack, IdCardFront, useStudentQrUrl } from "@/components/app/StudentIdCard";

export const Route = createFileRoute("/_authenticated/app/student/documents")({
  staticData: { sitemap: false },
  head: () => portalHead("ID Card / Form", "Preview and download your student ID card and profile form."),
  component: () => <RoleGate roles={["student"]}><Documents /></RoleGate>,
});

const PAGE_W = 794, PAGE_H = 1123;

function Documents() {
  const { data: me } = useMe();
  const s = me?.student;
  const { data, isLoading } = useQuery({
    queryKey: ["my-documents", s?.id],
    enabled: !!s,
    queryFn: async () => {
      if (!s) return null;
      const [form, rules, student, under] = await Promise.all([
        supabase.from("student_forms").select("*").eq("student_id", s.id).maybeSingle(),
        supabase.from("site_pages").select("content_html").eq("slug", "school-rules").maybeSingle(),
        supabase.from("students").select("*, academic_years(name)").eq("id", s.id).single(),
        supabase.from("site_pages").select("slug, content_html").in("slug", ["parent-undertaking", "student-undertaking"]),
      ]);
      const u = Object.fromEntries((under.data ?? []).map((r) => [r.slug, r.content_html]));
      return { form: form.data, rules: rules.data?.content_html ?? "", student: student.data, parentBody: u["parent-undertaking"] ?? "", studentBody: u["student-undertaking"] ?? "" };
    },
  });
  if (isLoading || !data || !s) return <Loading />;
  const st = data.student ?? s;
  return (
    <div>
      <PageHeader title="ID Card / Form" subtitle="Preview and download your documents" />
      <Tabs defaultValue="id">
        <TabsList className="mb-4"><TabsTrigger value="id">ID card</TabsTrigger><TabsTrigger value="form">Form</TabsTrigger></TabsList>
        <TabsContent value="id"><IdCardTab st={st} form={data.form} /></TabsContent>
        <TabsContent value="form">{data.form ? <FormTab st={st} form={data.form} rules={data.rules} parentBody={data.parentBody} studentBody={data.studentBody} /> : (
          <div className="card-surface p-6 text-sm">You have not filled your profile form yet. <Link to="/app/student/profile" className="font-medium text-primary">Fill it now →</Link></div>
        )}</TabsContent>
      </Tabs>
    </div>
  );
}

function useDownload() {
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); } catch (e) { console.error(e); toast.error("Could not create the PDF. Please try again."); } finally { setBusy(false); }
  };
  return { busy, run };
}

function Scaled({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  // Shows a fixed-size page inside narrow screens without changing the captured size.
  return <div className="max-w-full overflow-x-auto rounded-lg border border-border bg-muted/40 p-3"><div style={{ width: w, height: h }} className="mx-auto shadow-md">{children}</div></div>;
}

const ink = "var(--ink)", gold = "var(--gold)", paper = "#ffffff";

function IdCardTab({ st, form }: { st: any; form: any }) {
  const front = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null);
  const qrUrl = useStudentQrUrl(st.reg_no);
  const { busy, run } = useDownload();
  const download = () => {
    const frontNode = front.current, backNode = back.current;
    if (!frontNode || !backNode || !qrUrl) return;
    return run(() => exportIdCardA4(frontNode, backNode, `ID-card-${st.reg_no}.pdf`));
  };
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div><p className="mb-2 text-sm font-semibold">Front</p><Scaled w={CARD_W} h={CARD_H}><IdCardFront ref={front} st={st} qrUrl={qrUrl} /></Scaled></div>
        <div><p className="mb-2 text-sm font-semibold">Back</p><Scaled w={CARD_W} h={CARD_H}><IdCardBack ref={back} form={form} /></Scaled></div>
      </div>
      {!form && <p className="text-sm text-muted-foreground">Fill your profile form to show your guardian's details on the back of the card.</p>}
      <p className="text-sm text-muted-foreground">The PDF is an A4 page with the front and back side by side at real ID card size.</p>
      <Button onClick={download} disabled={busy || !qrUrl}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download ID card (PDF)</Button>
    </div>
  );
}

function Page({ title, children, innerRef, n, total }: { title: string; children: ReactNode; innerRef: (el: HTMLDivElement | null) => void; n: number; total: number }) {
  return (
    <Scaled w={PAGE_W} h={PAGE_H}>
      <div ref={innerRef} style={{ width: PAGE_W, height: PAGE_H, background: paper, color: "#111", fontFamily: "Georgia, serif" }} className="relative overflow-hidden px-16 py-14 text-[15px] leading-relaxed">
        <div className="flex items-center gap-4" style={{ borderBottom: `3px solid ${gold}`, paddingBottom: 12 }}>
          <img src={assetUrl(schoolLogo.url)} crossOrigin="anonymous" alt="" style={{ width: 64, height: 64 }} className="object-contain" />
          <div><p style={{ color: ink }} className="text-[24px] font-bold">{SCHOOL_NAME}</p><p dir="rtl" lang="ar" className="font-arabic text-[16px]">{SCHOOL_NAME_AR}</p></div>
        </div>
        <h2 style={{ color: ink }} className="mt-8 text-[20px] font-bold">{title}</h2>
        <div className="mt-4">{children}</div>
        <p className="absolute inset-x-16 bottom-8 text-right text-[12px]" style={{ color: "#777" }}>Page {n} of {total}</p>
      </div>
    </Scaled>
  );
}

function FormTab({ st, form, rules, parentBody, studentBody }: { st: any; form: any; rules: string; parentBody: string; studentBody: string }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const { busy, run } = useDownload();
  const name = [form.first_name, form.second_name, form.other_name].filter(Boolean).join(" ");
  const download = () => run(() => exportNodesToPdf(refs.current.filter(Boolean) as HTMLDivElement[], { ...A4_MM, filename: `Student-form-${st.reg_no}.pdf` }));
  const table = (rows: [string, unknown][]) => (
    <table className="mb-6 w-full border-collapse text-[14px]"><tbody>{rows.map(([k, v]) => (
      <tr key={k}><th style={{ background: "#f4f4f4", border: "1px solid #ccc", width: "38%" }} className="p-2 text-left font-semibold">{k}</th><td style={{ border: "1px solid #ccc" }} className="p-2">{(v as string) || "—"}</td></tr>))}</tbody></table>
  );
  const sign = (label: string) => <div className="absolute inset-x-16 bottom-20 flex justify-between gap-8 text-[13px]"><div className="flex-1"><div style={{ borderTop: "1px solid #111" }} /><p className="mt-1">{label}</p></div><div className="w-48"><div style={{ borderTop: "1px solid #111" }} /><p className="mt-1">Date</p></div></div>;
  const set = (i: number) => (el: HTMLDivElement | null) => { refs.current[i] = el; };
  return (
    <div className="space-y-6">
      <Page title="Student profile form" innerRef={set(0)} n={1} total={4}>
        <p className="mb-4 text-[14px]">Reg. no.: <strong>{st.reg_no}</strong> · Department: <strong>{deptLabel(st.department)}</strong> · Class: <strong>{st.academic_years?.name ?? "—"}</strong></p>
        <h3 className="mb-2 font-bold">Personal information</h3>
        {table([["First name", form.first_name], ["Second name", form.second_name], ["Other name", form.other_name], ["Date of birth", fmtDate(form.date_of_birth)], ["Phone number", form.phone], ["Email address", form.email]])}
        <h3 className="mb-2 font-bold">Parent / guardian</h3>
        {table([["Name", form.guardian_name], ["Phone number", form.guardian_phone], ["Relationship", form.guardian_relationship], ["Address", form.guardian_address]])}
        <h3 className="mb-2 font-bold">Address</h3>
        {table([["Address line 1", form.address_line1], ["Address line 2", form.address_line2], ["Address line 3", form.address_line3]])}
      </Page>
      <Page title="School rules" innerRef={set(1)} n={2} total={4}>
        {rules ? <RichContent html={rules} id="doc-rules" /> : <p>No rules published yet.</p>}
      </Page>
      <Page title="Parent / guardian undertaking" innerRef={set(2)} n={3} total={4}>
        <RichContent html={undertakingHtml(parentPrefix(form.parent_undertaking_name, name), parentBody)} id="doc-parent-u" />
        <p className="mt-4">☑ Accepted by <strong>{form.parent_undertaking_name}</strong></p>
        {sign("Parent / guardian signature")}
      </Page>
      <Page title="Student undertaking" innerRef={set(3)} n={4} total={4}>
        <RichContent html={undertakingHtml(studentPrefix(form.student_undertaking_name), studentBody)} id="doc-student-u" />
        <p className="mt-4">☑ Accepted by <strong>{form.student_undertaking_name}</strong></p>
        {sign("Student signature")}
      </Page>
      <Button onClick={download} disabled={busy}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download form (PDF)</Button>
    </div>
  );
}
