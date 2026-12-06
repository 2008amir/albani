import { callPortalAction } from "@/lib/portal-api";
import type { Department } from "@/lib/school";
import {
  createHeadmasterSchema,
  createStudentSchema,
  createTeacherSchema,
  resetUserPasswordSchema,
  sendFeeRemindersSchema,
  setHeadmasterStatusSchema,
  setStudentStatusSchema,
  deleteStudentSchema,
  deleteAcademicYearSchema,
  setTeacherActiveSchema,
} from "@/lib/portal-actions";

export type HeadmasterSummary = {
  department: Department | null;
  id: string;
  full_name: string | null;
  email: string | null;
  status: string;
  created_at: string;
};

/** These browser-safe functions call Lovable's server; no private server key is used on Vercel. */
export function createTeacher(args: { data: unknown }) {
  return callPortalAction<{ id: string; username: string; email: string }>(
    "createTeacher",
    createTeacherSchema.parse(args.data),
  );
}

export function createStudent(args: { data: unknown }) {
  return callPortalAction<{ id: string; reg_no: string }>("createStudent", createStudentSchema.parse(args.data));
}

export function setStudentStatus(args: { data: unknown }) {
  return callPortalAction<{ ok: true }>("setStudentStatus", setStudentStatusSchema.parse(args.data));
}

export function deleteStudent(args: { data: unknown }) {
  return callPortalAction<{ reg_no: string }>("deleteStudent", deleteStudentSchema.parse(args.data));
}

export function deleteAcademicYear(args: { data: unknown }) {
  return callPortalAction<{ students_deleted: number; exams_deleted: number; cleanup_failed: number }>("deleteAcademicYear", deleteAcademicYearSchema.parse(args.data));
}

export function setTeacherActive(args: { data: unknown }) {
  return callPortalAction<{ ok: true }>("setTeacherActive", setTeacherActiveSchema.parse(args.data));
}

export function resetUserPassword(args: { data: unknown }) {
  return callPortalAction<{ ok: true }>("resetUserPassword", resetUserPasswordSchema.parse(args.data));
}

export function createHeadmaster(args: { data: unknown }) {
  return callPortalAction<{ id: string }>("createHeadmaster", createHeadmasterSchema.parse(args.data));
}

export function listHeadmasters() {
  return callPortalAction<HeadmasterSummary[]>("listHeadmasters");
}

export function setHeadmasterStatus(args: { data: unknown }) {
  return callPortalAction<{ ok: true }>("setHeadmasterStatus", setHeadmasterStatusSchema.parse(args.data));
}

export function sendFeeReminders(args: { data: unknown }) {
  return callPortalAction<{ sent: number; skipped: number; failed: number; externalChannel: "not_configured" }>(
    "sendFeeReminders",
    sendFeeRemindersSchema.parse(args.data),
  );
}

export function resetAllStudentPasswords() {
  return callPortalAction<{ done: number; failed: number }>("resetAllStudentPasswords");
}
