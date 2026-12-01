import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { RoleGate } from "@/components/app/AppShell";
import { PageHeader, Loading, portalHead } from "@/components/app/bits";
import { RichContent } from "@/components/editor/RichContent";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { SCHOOL_NAME, SCHOOL_NAME_AR, deptLabel, fmtDate, studentName } from "@/lib/school";
import { parentPrefix, studentPrefix, undertakingHtml } from "@/lib/student-form";
import { exportNodesToPdf, ID_CARD_MM, A4_MM } from "@/lib/pdf-export";
import { assetUrl } from "@/lib/asset-url";
import schoolLogo from "@/assets/school-logo.png.asset.json";
import { useMe } from "@/lib/me";
import { ID_PHOTO_WIDTH, ID_QR_SIZE, studentPhotoUrl, studentQrUrl } from "@/lib/student-qr";

export const Route = createFileRoute("/_authenticated/app/student/documents")({
  staticData: { sitemap: false },
  head: () => portalHead("ID Card / Form", "Preview and download your student ID card and profile form."),
  component: () => <RoleGate roles={["student"]}><Documents /></RoleGate>,
});

// Card preview is drawn at 4px per mm so the PDF keeps the exact ID-1 proportions.
const CARD_W = 342, CARD_H = 216, PAGE_W = 794, PAGE_H = 1123;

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
  const [qrUrl, setQrUrl] = useState("");
  useEffect(() => { setQrUrl(studentQrUrl(window.location.origin, st.reg_no)); }, [st.reg_no]);
  const { busy, run } = useDownload();
  const name = studentName(st);
  const initials = `${st.first_name?.[0] ?? ""}${st.second_name?.[0] ?? ""}`.toUpperCase();
  const download = () => {
    const frontNode = front.current, backNode = back.current;
    if (!frontNode || !backNode || !qrUrl) return;
    return run(() => exportNodesToPdf([frontNode, backNode], { ...ID_CARD_MM, filename: `ID-card-${st.reg_no}.pdf` }));
  };
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-2">
        <div><p className="mb-2 text-sm font-semibold">Front</p><Scaled w={CARD_W} h={CARD_H}>
          <div ref={front} style={{ width: CARD_W, height: CARD_H, background: paper, fontFamily: "Georgia, serif" }} className="relative overflow-hidden rounded-[10px] text-[10px]">
            <div style={{ background: ink, height: 52 }} className="flex items-center gap-2 px-3">
              <img src={assetUrl(schoolLogo.url)} crossOrigin="anonymous" alt="" style={{ width: 36, height: 36 }} className="rounded-full bg-white object-contain" />
              <div style={{ color: "#fff" }} className="min-w-0 leading-tight"><p className="text-[13px] font-bold">{SCHOOL_NAME}</p><p dir="rtl" lang="ar" style={{ color: gold }} className="font-arabic text-[8px]">{SCHOOL_NAME_AR}</p></div>
            </div>
            <div style={{ background: gold, height: 3 }} />
            <div className="flex h-[141px] items-center gap-3 pl-3 pr-[80px]">
              {studentPhotoUrl(st.photo_path) ? <img src={studentPhotoUrl(st.photo_path)!} alt="" style={{ width: ID_PHOTO_WIDTH, height: ID_PHOTO_WIDTH, border: `2px solid ${gold}` }} className="shrink-0 rounded-md object-cover" /> : <div style={{ width: ID_PHOTO_WIDTH, height: ID_PHOTO_WIDTH, background: "var(--muted)", border: `2px solid ${gold}`, color: ink }} className="grid shrink-0 place-items-center rounded-md text-[26px] font-bold">{initials}</div>}
              <div className="min-w-0 space-y-1 leading-tight" style={{ color: "#111" }}>
                <p style={{ color: ink }} className="text-[13px] font-bold">{name}</p>
                <Row k="Reg. no." v={st.reg_no} /><Row k="Department" v={deptLabel(st.department)} /><Row k="Class" v={st.academic_years?.name ?? "—"} /><Row k="Enrolled" v={fmtDate(st.enrolled_at)} />
              </div>
            </div>
            {qrUrl && <QRCodeSVG value={qrUrl} size={ID_QR_SIZE} level="L" marginSize={4} title={`Student details for ${st.reg_no}`} className="absolute bottom-6 right-3" />}
            <div style={{ background: ink, color: "#fff" }} className="absolute inset-x-0 bottom-0 py-1 text-center text-[8px] font-semibold tracking-[0.3em]">STUDENT IDENTITY CARD</div>
          </div>
        </Scaled></div>
        <div><p className="mb-2 text-sm font-semibold">Back</p><Scaled w={CARD_W} h={CARD_H}>
          <div ref={back} style={{ width: CARD_W, height: CARD_H, background: paper, fontFamily: "Georgia, serif", color: "#111" }} className="relative flex flex-col justify-center overflow-hidden rounded-[10px] p-3 text-[9px] leading-snug">
            <p style={{ color: ink }} className="text-[11px] font-bold">Parent / guardian</p>
            <Row k="Name" v={form?.guardian_name ?? "—"} /><Row k="Phone" v={form?.guardian_phone ?? "—"} /><Row k="Address" v={form?.guardian_address ?? "—"} />
            <div style={{ borderTop: `1px solid ${gold}` }} className="my-2" />
            <p>This card is the property of {SCHOOL_NAME}. It must be carried at all times within the school and shown on request.</p>
            <p className="mt-1">If found, please return it to the school office.</p>
            <div className="mt-3 flex items-end justify-between">
              <div className="text-center">
                <svg viewBox="0 0 100 30" width="90" height="27" role="img" aria-label="Generated signature mark" className="text-ink">
                  <title>Generated signature mark</title>
                  <path d="M5 24 C12 16 19 5 23 4 C27 2 17 27 13 25 C10 23 23 15 31 14 C38 12 24 26 29 23 L40 13 C44 8 41 24 46 21 C50 17 53 11 54 13 C56 16 48 25 55 22 L66 15 C71 11 65 22 70 20 C74 18 77 13 80 15 C84 18 88 17 94 12 M14 27 C38 23 67 25 94 21 M58 8 L59 7" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                <div style={{ borderTop: "1px solid #111", width: 90 }} /><p className="mt-0.5 text-[8px]">Headmaster's signature</p>
              </div>
              <img src={assetUrl(schoolLogo.url)} crossOrigin="anonymous" alt="" style={{ width: 34, height: 34, opacity: 0.85 }} className="object-contain" />
            </div>
          </div>
        </Scaled></div>
      </div>
      {!form && <p className="text-sm text-muted-foreground">Fill your profile form to show your guardian's details on the back of the card.</p>}
      <Button onClick={download} disabled={busy || !qrUrl}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download ID card (PDF)</Button>
    </div>
  );
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return <p><span style={{ color: "#555" }}>{k}: </span><strong>{v}</strong></p>;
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
