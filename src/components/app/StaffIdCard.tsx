import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Download, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { SCHOOL_NAME, SCHOOL_NAME_AR, fmtDate } from "@/lib/school";
import { assetUrl } from "@/lib/asset-url";
import schoolLogo from "@/assets/school-logo.png.asset.json";
import { ID_PHOTO_WIDTH, ID_QR_SIZE, studentPhotoUrl } from "@/lib/student-qr";
import { staffDepartments, staffQrUrl, staffTitle, type StaffCard } from "@/lib/staff-card";
import { exportIdCardA4 } from "@/lib/pdf-export";
import { CARD_H, CARD_W } from "@/components/app/StudentIdCard";
import { Button } from "@/components/ui/button";

const ink = "var(--ink)", gold = "var(--gold)", paper = "#ffffff";
const fileName = (c: StaffCard) => `Staff-ID-card-${c.staff_no}.pdf`;

/** The QR link uses the current website origin, which only exists in the browser. */
export function useStaffQrUrl(staffNo: string) {
  const [url, setUrl] = useState("");
  useEffect(() => { setUrl(staffQrUrl(window.location.origin, staffNo)); }, [staffNo]);
  return url;
}

function Row({ k, v }: { k: string; v: ReactNode }) {
  return <p><span style={{ color: "#555" }}>{k}: </span><strong>{v}</strong></p>;
}

export function StaffCardFront({ card, qrUrl, ref }: { card: StaffCard; qrUrl: string; ref?: Ref<HTMLDivElement> }) {
  const initials = card.full_name.split(/\s+/).slice(0, 2).map((w) => w[0] ?? "").join("").toUpperCase();
  const photo = studentPhotoUrl(card.photo_path);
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
          <p style={{ color: ink }} className="text-[13px] font-bold">{card.full_name}</p>
          <Row k="Title" v={staffTitle(card.title)} /><Row k="ID no." v={card.staff_no} /><Row k="Department" v={staffDepartments(card)} /><Row k="Enrolled" v={fmtDate(card.enrolled_at)} />
        </div>
      </div>
      {qrUrl && <QRCodeSVG value={qrUrl} size={ID_QR_SIZE} level="L" marginSize={4} title={`Staff details for ${card.staff_no}`} className="absolute bottom-6 right-3" />}
      <div style={{ background: ink, color: "#fff" }} className="absolute inset-x-0 bottom-0 py-1 text-center text-[8px] font-semibold tracking-[0.3em]">STAFF IDENTITY CARD</div>
    </div>
  );
}

export function StaffCardBack({ card, ref }: { card: StaffCard; ref?: Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} style={{ width: CARD_W, height: CARD_H, background: paper, fontFamily: "Georgia, serif", color: "#111" }} className="relative flex flex-col justify-center overflow-hidden rounded-[10px] p-3 text-[9px] leading-snug">
      <p style={{ color: ink }} className="text-[11px] font-bold">{staffTitle(card.title)} · {card.staff_no}</p>
      <Row k="Name" v={card.full_name} /><Row k="Phone" v={card.phone || "—"} />
      <div style={{ borderTop: `1px solid ${gold}` }} className="my-2" />
      <p>This card certifies that the holder is a member of staff of {SCHOOL_NAME}. It remains the property of the school and must be shown on request.</p>
      <p className="mt-1">If found, please return it to the school office.</p>
      <div className="mt-3 flex items-end justify-between">
        <div className="text-center">
          <svg viewBox="0 0 100 30" width="90" height="27" role="img" aria-label="Generated signature mark" className="text-ink">
            <title>Generated signature mark</title>
            <path d="M5 24 C12 16 19 5 23 4 C27 2 17 27 13 25 C10 23 23 15 31 14 C38 12 24 26 29 23 L40 13 C44 8 41 24 46 21 C50 17 53 11 54 13 C56 16 48 25 55 22 L66 15 C71 11 65 22 70 20 C74 18 77 13 80 15 C84 18 88 17 94 12 M14 27 C38 23 67 25 94 21 M58 8 L59 7" fill="none" stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div style={{ borderTop: "1px solid #111", width: 90 }} /><p className="mt-0.5 text-[8px]">Authorised signature</p>
        </div>
        <img src={assetUrl(schoolLogo.url)} crossOrigin="anonymous" alt="" style={{ width: 34, height: 34, opacity: 0.85 }} className="object-contain" />
      </div>
    </div>
  );
}

/** One staff member's card (front and back) with its own Download button. */
export function StaffCardItem({ card, disabled = false }: { card: StaffCard; disabled?: boolean }) {
  const front = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null);
  const qrUrl = useStaffQrUrl(card.staff_no);
  const [busy, setBusy] = useState(false);
  const download = async () => {
    if (!front.current || !back.current) return;
    setBusy(true);
    try { await exportIdCardA4(front.current, back.current, fileName(card)); }
    catch (e) { console.error(e); toast.error("Could not create the PDF. Please try again."); }
    finally { setBusy(false); }
  };
  return (
    <article className="min-w-0 rounded-lg border border-border bg-card p-4">
      <div className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0"><h2 className="truncate font-semibold">{card.full_name}</h2><p className="truncate text-sm text-muted-foreground">{card.staff_no} · {staffTitle(card.title)} · {staffDepartments(card)}</p></div>
        <Button size="sm" variant="outline" className="shrink-0" onClick={download} disabled={busy || disabled || !qrUrl} aria-label={`Download ID card of ${card.full_name}`}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}Download</Button>
      </div>
      <div className="max-w-full overflow-x-auto rounded-md bg-muted/40 p-3">
        <div className="flex w-max gap-3"><div className="shadow-md"><StaffCardFront ref={front} card={card} qrUrl={qrUrl} /></div><div className="shadow-md"><StaffCardBack ref={back} card={card} /></div></div>
      </div>
    </article>
  );
}

/** Draws one staff card off-screen, waits for its images, saves the PDF, then reports back. */
export function StaffBulkJob({ card, onDone }: { card: StaffCard; onDone: (ok: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null), front = useRef<HTMLDivElement>(null), back = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const imgs = Array.from(box.current?.querySelectorAll("img") ?? []);
        await Promise.all(imgs.map((img) => img.complete ? null : new Promise((res) => { img.onload = res; img.onerror = res; })));
        if (!live || !front.current || !back.current) return;
        await exportIdCardA4(front.current, back.current, fileName(card));
        await new Promise((res) => setTimeout(res, 250)); // browsers drop downloads fired back to back
        if (live) done.current(true);
      } catch (e) { console.error(e); if (live) done.current(false); }
    })();
    return () => { live = false; };
  }, [card]);
  return (
    <div ref={box} aria-hidden style={{ position: "fixed", left: -10000, top: 0, width: CARD_W * 2, height: CARD_H }} className="flex">
      <StaffCardFront ref={front} card={card} qrUrl={staffQrUrl(window.location.origin, card.staff_no)} /><StaffCardBack ref={back} card={card} />
    </div>
  );
}
