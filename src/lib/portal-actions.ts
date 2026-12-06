import { z } from "zod";

export const departmentSchema = z.enum(["islamiyya", "tahfiz", "extra"]);

export const usernameLoginSchema = z.object({
  username: z.string().trim().toLowerCase().min(3).max(32),
  password: z.string().min(1).max(72),
});

export const createTeacherSchema = z.object({
  full_name: z.string().trim().min(3).max(120),
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/, "Username: 3–32 letters, numbers, . _ -"),
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
  departments: z.array(departmentSchema).min(1, "Choose at least one category"),
});

export const createStudentSchema = z.object({
  first_name: z.string().trim().min(1).max(60),
  second_name: z.string().trim().min(1).max(60),
  other_name: z.string().trim().max(60).optional().default(""),
  department: departmentSchema,
  academic_year_id: z.string().uuid(),
  phone: z.string().trim().max(20).regex(/^[0-9+\s-]*$/, "Invalid phone number").optional().default(""),
});

export const deleteStudentSchema = z.object({ student_id: z.string().uuid() });
export const deleteAcademicYearSchema = z.object({ year_id: z.string().uuid(), confirmed: z.literal(true) });

export const setStudentStatusSchema = z.object({
  student_id: z.string().uuid(),
  status: z.enum(["active", "suspended", "graduated"]),
});

export const setTeacherActiveSchema = z.object({
  teacher_id: z.string().uuid(),
  active: z.boolean(),
});

export const resetUserPasswordSchema = z.object({
  user_id: z.string().uuid(),
  password: z.string().min(8).max(72),
  kind: z.enum(["teacher", "student", "headmaster"]),
});

export const createHeadmasterSchema = z.object({
  department: departmentSchema,
  full_name: z.string().trim().min(3).max(120),
  email: z.string().trim().toLowerCase().email().max(255),
  password: z.string().min(8).max(72),
});

export const setHeadmasterStatusSchema = z.object({
  user_id: z.string().uuid(),
  active: z.boolean(),
});

export const sendFeeRemindersSchema = z.object({ department: departmentSchema });

export const portalActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("signInWithUsername"), data: usernameLoginSchema }),
  z.object({ action: z.literal("createTeacher"), data: createTeacherSchema }),
  z.object({ action: z.literal("createStudent"), data: createStudentSchema }),
  z.object({ action: z.literal("setStudentStatus"), data: setStudentStatusSchema }),
  z.object({ action: z.literal("deleteStudent"), data: deleteStudentSchema }),
  z.object({ action: z.literal("deleteAcademicYear"), data: deleteAcademicYearSchema }),
  z.object({ action: z.literal("setTeacherActive"), data: setTeacherActiveSchema }),
  z.object({ action: z.literal("resetUserPassword"), data: resetUserPasswordSchema }),
  z.object({ action: z.literal("createHeadmaster"), data: createHeadmasterSchema }),
  z.object({ action: z.literal("listHeadmasters"), data: z.unknown().optional() }),
  z.object({ action: z.literal("setHeadmasterStatus"), data: setHeadmasterStatusSchema }),
  z.object({ action: z.literal("sendFeeReminders"), data: sendFeeRemindersSchema }),
  z.object({ action: z.literal("resetAllStudentPasswords"), data: z.unknown().optional() }),
]);

export type PortalActionName = z.infer<typeof portalActionSchema>["action"];
