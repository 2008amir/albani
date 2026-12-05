import { studentFormSchema } from "@/lib/student-form";

/** Only validated submissions count as completed profiles; photos are optional. */
export function isCompletedStudentProfile(form: unknown): boolean {
  if (!form || typeof form !== "object") return false;
  const normalized = { ...form } as Record<string, unknown>;
  for (const key of ["other_name", "email", "address_line2", "address_line3"]) {
    if (normalized[key] === null) normalized[key] = "";
  }
  return studentFormSchema.safeParse(normalized).success;
}