import { z } from "zod";

export const RELATIONSHIPS = ["Parent", "Teacher", "Brother", "Sister", "Family", "Neighbour"] as const;

const req = (label: string, max = 120) => z.string().trim().min(1, `${label} is required`).max(max);
const opt = (max = 120) => z.string().trim().max(max).optional().transform((v) => (v ? v : null));

export const studentFormSchema = z.object({
  first_name: req("First name"),
  second_name: req("Second name"),
  other_name: opt(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth is required"),
  phone: req("Phone number", 30),
  email: z.string().trim().max(255).email("Enter a valid email").optional().or(z.literal("")).transform((v) => (v ? v : null)),
  guardian_name: req("Parent/guardian name"),
  guardian_phone: req("Parent/guardian phone", 30),
  guardian_relationship: z.enum(RELATIONSHIPS, { message: "Choose the relationship" }),
  guardian_address: req("Parent/guardian address", 300),
  address_line1: req("Address line 1", 200),
  address_line2: opt(200),
  address_line3: opt(200),
  parent_undertaking_name: req("Parent undertaking name"),
  parent_accepted: z.literal(true, { message: "The parent/guardian must accept the undertaking" }),
  student_undertaking_name: req("Student undertaking name"),
  student_accepted: z.literal(true, { message: "The student must accept the undertaking" }),
});
export type StudentFormInput = z.input<typeof studentFormSchema>;
export type StudentForm = z.output<typeof studentFormSchema> & { updated_at?: string };

// Undertakings are written in Hausa, the language parents and students read them in.
export const parentUndertaking = (parent: string, student: string) =>
  `${parentPrefix(parent, student)} na karanta kuma na fahimci dokoki da ƙa'idojin Albani Katsina. Na yi alƙawarin tabbatar da cewa ɗana/ɗiyata zai kiyaye su, ya riƙa zuwa makaranta a kai a kai, ya biya kuɗin makaranta a kan lokaci, kuma na amince da matakan ladabtarwa da makaranta za ta ɗauka.`;
export const studentUndertaking = (student: string) =>
  `${studentPrefix(student)} na yi alƙawarin kiyaye dukkan dokoki da ƙa'idojin Albani Katsina, in girmama malamaina da abokan karatuna, in riƙa zuwa a kan lokaci, in yi ƙwazo a karatuna, kuma na amince da duk wata ladabtarwa idan na karya dokoki.`;

export function parentPrefix(parent: string, student: string) { return `Ni, ${parent || "…………"}, mahaifi/mai kula da ${student || "…………"},`; }
export function studentPrefix(student: string) { return `Ni, ${student || "…………"},`; }
/** Joins the fixed "I, …," opening with the admin-edited undertaking body (rich HTML). */
export function undertakingHtml(prefix: string, body: string) {
  const b = body.trim();
  if (!b) return `<p>${esc(prefix)}</p>`;
  return b.startsWith("<p>") ? b.replace(/^<p>/, `<p>${esc(prefix)} `) : `<p>${esc(prefix)}</p>${b}`;
}

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** Printable form document (opened in a new window so it can be saved as PDF). */
export function formDocumentHtml(f: StudentForm, meta: { reg_no: string; department: string; rulesHtml: string }) {
  const row = (k: string, v: unknown) => `<tr><th>${esc(k)}</th><td>${esc(v || "—")}</td></tr>`;
  const name = [f.first_name, f.second_name, f.other_name].filter(Boolean).join(" ");
  return `<!doctype html><html><head><meta charset="utf-8"><title>Student form — ${esc(meta.reg_no)}</title><style>
body{font-family:Georgia,serif;max-width:760px;margin:24px auto;padding:0 16px;color:#111}h1{font-size:22px;margin:0}h2{font-size:16px;border-bottom:1px solid #999;padding-bottom:4px;margin-top:24px}
table{width:100%;border-collapse:collapse;font-size:14px}th{text-align:left;width:40%;padding:6px;border:1px solid #ccc;background:#f4f4f4}td{padding:6px;border:1px solid #ccc}p{font-size:14px;line-height:1.6}.ar{direction:rtl;font-size:18px}
</style></head><body>
<h1>Albani Katsina — Student Profile Form</h1><p class="ar">مدرسة محمد ناصر الدين الألباني الإسلامية وتحفيظ القرآن</p>
<p>Registration no.: <strong>${esc(meta.reg_no)}</strong> · Department: <strong>${esc(meta.department)}</strong>${f.updated_at ? ` · Updated: ${esc(new Date(f.updated_at).toLocaleDateString("en-GB"))}` : ""}</p>
<h2>Personal information</h2><table>${row("First name", f.first_name)}${row("Second name", f.second_name)}${row("Other name", f.other_name)}${row("Date of birth", f.date_of_birth)}${row("Phone number", f.phone)}${row("Email address", f.email)}</table>
<h2>Parent / guardian</h2><table>${row("Name", f.guardian_name)}${row("Phone number", f.guardian_phone)}${row("Relationship", f.guardian_relationship)}${row("Address", f.guardian_address)}</table>
<h2>Address</h2><table>${row("Address line 1", f.address_line1)}${row("Address line 2", f.address_line2)}${row("Address line 3", f.address_line3)}</table>
<h2>School rules</h2><div>${meta.rulesHtml}</div>
<h2>Parent undertaking</h2><p>${esc(parentUndertaking(f.parent_undertaking_name, name))}</p><p>☑ Accepted</p>
<h2>Student undertaking</h2><p>${esc(studentUndertaking(f.student_undertaking_name))}</p><p>☑ Accepted</p>
<script>window.onload=()=>window.print()</script></body></html>`;
}

export function openFormDocument(html: string) {
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open(); w.document.write(html); w.document.close();
  return true;
}
