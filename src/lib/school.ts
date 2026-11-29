export const SCHOOL_NAME = "Albani Katsina";
export const SCHOOL_NAME_AR = "مدرسة محمد ناصر الدين الألباني الإسلامية وتحفيظ القرآن";

export type Department = "islamiyya" | "tahfiz" | "extra";
export const DEPARTMENTS: { value: Department; label: string; teacherCode: string; studentCode: string }[] = [
  { value: "islamiyya", label: "Islamiyya", teacherCode: "TI", studentCode: "SI" },
  { value: "tahfiz", label: "Tahfiz", teacherCode: "TT", studentCode: "ST" },
  { value: "extra", label: "Extra Lesson", teacherCode: "TE", studentCode: "SE" },
];
export const deptLabel = (d: string | null | undefined) =>
  DEPARTMENTS.find((x) => x.value === d)?.label ?? "—";

/** Mirrors public.grade_for in the database. 45 is a D. */
export function gradeFor(score: number): string {
  if (score >= 70) return "A";
  if (score >= 60) return "B";
  if (score >= 50) return "C";
  if (score >= 45) return "D";
  if (score >= 40) return "E";
  return "F";
}

/** Student accounts sign in with their registration number; auth needs an email underneath. */
export const STUDENT_EMAIL_DOMAIN = "students.albanikatsina.app";
export const studentEmail = (regNo: string) =>
  `${regNo.trim().toLowerCase().replace(/[^a-z0-9]/g, "")}@${STUDENT_EMAIL_DOMAIN}`;
export const STUDENT_INITIAL_PASSWORD = "General002";

export const regPrefix = (d: Department) =>
  d === "extra" ? "MAKE" : d === "islamiyya" ? "MAKI" : "MAKT";

/** Academic-year code: 1 to 3 letters or numbers, e.g. 25, A1 or ABC. */
export const YEAR_CODE_RE = /^[A-Z0-9]{1,3}$/;
/** Keeps whatever the user typed inside the year-code rule. */
export const sanitizeYearCode = (v: string) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 3);
/** Registration number: department prefix + year code (1-3 letters/numbers) + 4-digit sequence. */
export const REG_NO_RE = /^MAK[EIT][A-Z0-9]{5,7}$/;

export const fmtMoney = (n: number | string | null | undefined) =>
  "₦" + Number(n ?? 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const fmtDate = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "—";
export const fmtDateTime = (d: string | null | undefined) =>
  d ? new Date(d).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

export const studentName = (s: { first_name: string; second_name: string; other_name?: string | null }) =>
  [s.first_name, s.second_name, s.other_name].filter(Boolean).join(" ");

export function contactHref(type: string | null | undefined, info: string | null | undefined): string | undefined {
  if (!type || !info) return undefined;
  const v = info.trim();
  if (/^https?:\/\//i.test(v)) return v;
  const handle = v.replace(/^@/, "");
  switch (type) {
    case "email": return `mailto:${v}`;
    case "phone": return `tel:${v.replace(/\s/g, "")}`;
    case "whatsapp": return `https://wa.me/${v.replace(/\D/g, "")}`;
    case "tiktok": return `https://www.tiktok.com/@${handle}`;
    case "facebook": return `https://facebook.com/${handle}`;
    case "instagram": return `https://instagram.com/${handle}`;
    case "telegram": return `https://t.me/${handle}`;
    case "x": return `https://x.com/${handle}`;
    default: return undefined;
  }
}
export const CONTACT_TYPES = [
  { value: "email", label: "Email" }, { value: "phone", label: "Phone" }, { value: "whatsapp", label: "WhatsApp" },
  { value: "tiktok", label: "TikTok" }, { value: "facebook", label: "Facebook" }, { value: "instagram", label: "Instagram" },
  { value: "telegram", label: "Telegram" }, { value: "x", label: "X" }, { value: "address", label: "Address" },
];
