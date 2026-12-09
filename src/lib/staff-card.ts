import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { deptLabel, type Department } from "@/lib/school";

export type StaffTitle = "admin" | "headmaster" | "teacher";
export type StaffCard = {
  user_id: string; staff_no: string; full_name: string; title: StaffTitle; departments: Department[];
  phone: string | null; photo_path: string | null; enrolled_at: string; status: string;
};
export type StaffQrDetails = Pick<StaffCard, "staff_no" | "full_name" | "title" | "departments" | "photo_path" | "enrolled_at"> & { status: "active" | "suspended" | "graduated" };

export const STAFF_NO_RE = /^STF[0-9]{4,9}$/;
export const STAFF_TITLE: Record<StaffTitle, string> = { admin: "Admin", headmaster: "Headmaster", teacher: "Teacher" };
export const staffTitle = (t: string) => STAFF_TITLE[t as StaffTitle] ?? t;
export const staffDepartments = (c: Pick<StaffCard, "title" | "departments">) =>
  c.departments.length ? c.departments.map(deptLabel).join(", ") : c.title === "admin" ? "All departments" : "—";

export function staffQrUrl(origin: string, staffNo: string) {
  return new URL(`/qr/staff/${encodeURIComponent(staffNo.trim().toUpperCase())}`, origin).href;
}

/** Optional, but when given it must look like a phone number (same rule as the database). */
export const staffPhoneSchema = z.string().trim().regex(/^[0-9+() -]{7,20}$/, "Enter a valid phone number").or(z.literal(""));

/** Department and search filters of the staff ID cards page. Administrators belong to no department. */
export function filterStaffCards<T extends Pick<StaffCard, "full_name" | "staff_no" | "departments">>(rows: T[], dept: string, search: string) {
  const q = search.trim().toLowerCase();
  return rows.filter((r) => (dept === "all" || r.departments.includes(dept as Department)) && (!q || `${r.full_name} ${r.staff_no}`.toLowerCase().includes(q)));
}

/** The database decides who the caller may see: everyone (admin), own department (headmaster) or only themselves. */
export const staffCardsQuery = queryOptions({
  queryKey: ["staff-cards"],
  queryFn: async (): Promise<StaffCard[]> => {
    const { data, error } = await supabase.rpc("staff_id_cards");
    if (error) throw error;
    return (data ?? []) as StaffCard[];
  },
});
