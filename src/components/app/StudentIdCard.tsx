import { useEffect, useState, type ReactNode, type Ref } from "react";
import { QRCodeSVG } from "qrcode.react";
import { SCHOOL_NAME, SCHOOL_NAME_AR, deptLabel, fmtDate, studentName } from "@/lib/school";
import { assetUrl } from "@/lib/asset-url";
import schoolLogo from "@/assets/school-logo.png.asset.json";
import { ID_PHOTO_WIDTH, ID_QR_SIZE, studentPhotoUrl, studentQrUrl } from "@/lib/student-qr";

// Drawn at 4px per mm so captures keep the exact ID-1 proportions.
export const CARD_W = 342, CARD_H = 216;
const ink = "var(--ink)", gold = "var(--gold)", paper = "#ffffff";

export type IdCardStudent = {
  reg_no: string; first_name: string; second_name: string; other_name?: string | null;
  department: string; enrolled_at: string; photo_path?: string | null; academic_years?: { name: string } | null;
};
export type IdCardGuardian = { guardian_name?: string | null; guardian_phone?: string | null; guardian_address?: string | null } | null | undefined;

/** The QR link uses the current website origin, which only exists in the browser. */
export function useStudentQrUrl(regNo: string) {
  const [url, setUrl] = useState("");
  useEffect(() => { setUrl(studentQrUrl(window.location.origin, regNo)); }, [regNo]);
  return url;
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return <p><span style={{ color: "#555" }}>{k}: </span><strong>{v}</strong></p>;
}

export function IdCardFront({ st, qrUrl, ref }: { st: IdCardStudent; qrUrl: string; ref?: Ref<HTMLDivElement> }) {
  const initials = `${st.first_name?.[0] ?? ""}${st.second_name?.[0] ?? ""}`.toUpperCase();
  const photo = studentPhotoUrl(st.photo_path);
  return (
    <div ref={ref} style={{ width: CARD_W, height: CARD_H, background: paper, fontFamily: "Georgia, serif" }} className="relative overflow-hidden rounded-[10px] text-[10px]">
      <div style={{ background: ink, height: 52 }} className="flex items-center gap-2 px-3">
        <img src={assetUrl(schoolLogo.url)} crossOrigin="anonymous" alt="" style={{ width: 36, height: 36 }} className="rounded-full bg-white object-contain" />
        <div style={{ color: "#fff" }} className="min-w-0 leading-tight"><p className="text-[13px] font-bold">{SCHOOL_NAME}</p><p dir="rtl" lang="ar" style={{ color: gold }} className="font-arabic text-[8px]">{SCHOOL_NAME_AR}</p></div>
      </div>
      <div style={{ background: gold, height: 3 }} />
      <div className="flex h-[141px] items-center gap-3 pl-3 pr-[80px]">
        {photo ? <img src={photo} alt="" style={{ width: ID_PHOTO_WIDTH, height: ID_PHOTO_WIDTH, border: `2px solid ${gold}` }} className="shrink-0 rounded-md object-cover" /> : <div style={{ width: ID_PHOTO_WIDTH, height: ID_PHOTO_WIDTH, background: "var(--muted)", border: `2px solid ${gold}`, color: ink }} className="grid shrink-0 place-items-center rounded-md text-[26px] font-bold">{initials}</div>}
        <div className="min-w-0 space-y-1 leading-tight" style={{ color: "#111" }}>
          <p style={{ color: ink }} className="text-[13px] font-bold">{studentName(st)}</p>
          <Row k="Reg. no." v={st.reg_no} /><Row k="Department" v={deptLabel(st.department)} /><Row k="Class" v={st.academic_years?.name ?? "—"} /><Row k="Enrolled" v={fmtDate(st.enrolled_at)} />
        </div>
      </div>
      {qrUrl && <QRCodeSVG value={qrUrl} size={ID_QR_SIZE} level="L" marginSize={4} title={`Student details for ${st.reg_no}`} className="absolute bottom-6 right-3" />}
      <div style={{ background: ink, color: "#fff" }} className="absolute inset-x-0 bottom-0 py-1 text-center text-[8px] font-semibold tracking-[0.3em]">STUDENT IDENTITY CARD</div>
    </div>
  );
}

export function IdCardBack({ form, ref }: { form: IdCardGuardian; ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} style={{ width: CARD_W, height: CARD_H, background: paper, fontFamily: "Georgia, serif", color: "#111" }} className="relative flex flex-col justify-center overflow-hidden rounded-[10px] p-3 text-[9px] leading-snug">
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
  );
}
