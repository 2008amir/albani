import { createFileRoute } from "@tanstack/react-router";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { portalActionSchema } from "@/lib/portal-actions";
import { studentEmail, STUDENT_INITIAL_PASSWORD, type Department } from "@/lib/school";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Accept",
  "Access-Control-Max-Age": "86400",
  "Cache-Control": "no-store",
} as const;
const BAN = "876000h";

function json(body: unknown, status = 200) {
  return Response.json(body, { status, headers: CORS_HEADERS });
}

class ActionError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

function serverClient(url: string, key: string, token?: string): SupabaseClient<Database> {
  return createClient<Database>(url, key, {
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      fetch: (input, init) => {
        const headers = new Headers(input instanceof Request ? input.headers : undefined);
        if (init?.headers) new Headers(init.headers).forEach((value, name) => headers.set(name, value));
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

async function authenticate(request: Request, url: string, key: string) {
  const auth = request.headers.get("authorization");
  const token = auth?.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token || token.split(".").length !== 3) throw new ActionError("Please sign in again.", 401);
  const supabase = serverClient(url, key, token);
  const { data, error } = await supabase.auth.getClaims(token);
  if (error || !data?.claims?.sub) throw new ActionError("Your session has expired. Please sign in again.", 401);
  return { supabase, userId: data.claims.sub };
}

type Ctx = { supabase: SupabaseClient<Database>; userId: string };

async function assertCan(ctx: Ctx, module: string, action: string) {
  const { data, error } = await ctx.supabase.rpc("can", { _uid: ctx.userId, _module: module, _action: action });
  if (error) throw new ActionError("Your permissions could not be checked. Please try again.", 403);
  if (!data) throw new ActionError("You do not have permission to do this.", 403);
}

async function assertAdmin(ctx: Ctx) {
  const { data, error } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (error || !data) throw new ActionError("Only administrators can do this.", 403);
}

async function assertDepartment(ctx: Ctx, department: Department) {
  const { data, error } = await ctx.supabase.rpc("can_access_department", { _uid: ctx.userId, _department: department });
  if (error || !data) throw new ActionError("You can only manage your own department.", 403);
}

async function assertStudent(ctx: Ctx, id: string) {
  const { data, error } = await ctx.supabase.from("students").select("department").eq("id", id).maybeSingle();
  if (error || !data) throw new ActionError("Student not found in your department.", 403);
  await assertDepartment(ctx, data.department);
}

async function assertTeacher(ctx: Ctx, id: string) {
  const { data, error } = await ctx.supabase.rpc("headmaster_teacher_access", { _uid: ctx.userId, _teacher: id, _write: true });
  if (error || !data) throw new ActionError("Only administrators can change a teacher shared with another department.", 403);
}

async function privileged() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function audit(actor: string, action: string, table: string, recordId: string | null, oldV: unknown, newV: unknown) {
  const a = await privileged();
  await a.from("audit_logs").insert({
    actor_id: actor,
    action,
    table_name: table,
    record_id: recordId,
    old_value: oldV as never,
    new_value: newV as never,
  });
}

async function setRole(uid: string, role: "teacher" | "headmaster") {
  const a = await privileged();
  const { error } = await a.from("user_roles").insert({ user_id: uid, role });
  if (error && error.code !== "23505") throw new Error(error.message);
  await a.from("user_roles").delete().eq("user_id", uid).eq("role", "student");
}

export const Route = createFileRoute("/api/public/portal-actions")({
  staticData: { sitemap: false },
  server: {
    handlers: {
      OPTIONS: async () => new Response(null, { status: 204, headers: CORS_HEADERS }),
      POST: async ({ request }) => {
        try {
          const url = process.env["SUPABASE_URL"];
          const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
          if (!url || !key) return json({ error: "The secure school server is not configured." }, 500);

          const body = await request.json().catch(() => null);
          const parsed = portalActionSchema.safeParse(body);
          if (!parsed.success) return json({ error: "Please check the information and try again." }, 400);
          const input = parsed.data;

          if (input.action === "signInWithUsername") {
            const a = await privileged();
            const { data: teacher } = await a.from("teachers").select("email").eq("username", input.data.username).maybeSingle();
            if (!teacher) return json({ data: { ok: false, error: "Invalid username or password" } });
            const sb = serverClient(url, key);
            const { data: session, error } = await sb.auth.signInWithPassword({
              email: teacher.email,
              password: input.data.password,
            });
            if (error || !session.session) {
              return json({ data: { ok: false, error: error?.message?.includes("banned") ? "This account is deactivated." : "Invalid username or password" } });
            }
            return json({ data: { ok: true, access_token: session.session.access_token, refresh_token: session.session.refresh_token } });
          }

          const ctx = await authenticate(request, url, key);
          const { userId } = ctx;

          switch (input.action) {
            case "createTeacher": {
              await assertCan(ctx, "teachers", "add");
              for (const department of input.data.departments) await assertDepartment(ctx, department);
              const a = await privileged();
              const { data: dupe } = await a.from("teachers").select("id, username, email").or(`username.eq.${input.data.username},email.eq.${input.data.email}`);
              if (dupe?.[0]) throw new ActionError(dupe[0].username === input.data.username ? "That username is already taken." : "That email is already in use.");
              const { data: created, error } = await a.auth.admin.createUser({
                email: input.data.email,
                password: input.data.password,
                email_confirm: true,
                app_metadata: { initial_role: "teacher" },
                user_metadata: { full_name: input.data.full_name, username: input.data.username },
              });
              if (error || !created.user) throw new ActionError(error?.message ?? "Could not create the account");
              const uid = created.user.id;
              try {
                await setRole(uid, "teacher");
              } catch (error) {
                await a.auth.admin.deleteUser(uid);
                throw error;
              }
              const { data: teacher, error: teacherError } = await a.from("teachers").insert({
                user_id: uid,
                full_name: input.data.full_name,
                username: input.data.username,
                email: input.data.email,
              }).select().single();
              if (teacherError || !teacher) {
                await a.auth.admin.deleteUser(uid);
                throw new ActionError(teacherError?.message ?? "Could not save teacher");
              }
              const { error: departmentError } = await a.from("teacher_departments").insert(
                input.data.departments.map((department) => ({ teacher_id: teacher.id, department })),
              );
              if (departmentError) {
                await a.from("teachers").delete().eq("id", teacher.id);
                await a.auth.admin.deleteUser(uid);
                throw new ActionError(departmentError.message);
              }
              await a.from("notifications").insert([
                { user_id: uid, title: "Welcome to Albani Katsina", body: "Your teacher account has been created.", link: "/app" },
                { user_id: userId, title: "Teacher account created", body: `${input.data.full_name} (${input.data.username}) can now sign in.`, link: `/app/teachers/${teacher.id}` },
              ]);
              await audit(userId, "create_teacher", "teachers", teacher.id, null, { ...teacher, departments: input.data.departments });
              return json({ data: { id: teacher.id, username: input.data.username, email: input.data.email } });
            }

            case "createStudent": {
              await assertCan(ctx, "students", "add");
              await assertDepartment(ctx, input.data.department);
              const a = await privileged();
              const { data: regNo, error: regError } = await a.rpc("next_reg_no", { _dept: input.data.department, _year: input.data.academic_year_id });
              if (regError || !regNo) throw new ActionError(regError?.message ?? "Could not generate registration number");
              const fullName = [input.data.first_name, input.data.second_name, input.data.other_name].filter(Boolean).join(" ");
              const { data: created, error } = await a.auth.admin.createUser({
                email: studentEmail(regNo),
                password: STUDENT_INITIAL_PASSWORD,
                email_confirm: true,
                app_metadata: { initial_role: "student" },
                user_metadata: { full_name: fullName, username: regNo.toLowerCase(), must_change_password: true },
              });
              if (error || !created.user) {
                await a.rpc("release_reg_no", { _dept: input.data.department, _year: input.data.academic_year_id, _reg: regNo });
                throw new ActionError(error?.message ?? "Could not create the student account");
              }
              const uid = created.user.id;
              const { data: student, error: studentError } = await a.from("students").insert({
                user_id: uid,
                reg_no: regNo,
                first_name: input.data.first_name,
                second_name: input.data.second_name,
                other_name: input.data.other_name || null,
                department: input.data.department,
                academic_year_id: input.data.academic_year_id,
                phone: input.data.phone || null,
              }).select().single();
              if (studentError || !student) {
                await a.auth.admin.deleteUser(uid);
                await a.rpc("release_reg_no", { _dept: input.data.department, _year: input.data.academic_year_id, _reg: regNo });
                throw new ActionError(studentError?.message ?? "Could not save student");
              }
              await a.from("student_enrollments").insert({ student_id: student.id, academic_year_id: input.data.academic_year_id });
              await a.from("notifications").insert({ user_id: userId, title: "Student registered", body: `${fullName} — ${regNo}`, link: `/app/students/${student.id}` });
              await audit(userId, "create_student", "students", student.id, null, student);
              return json({ data: { id: student.id, reg_no: regNo } });
            }

            case "deleteAcademicYear": {
              await assertCan(ctx, "academic_years", "edit");
              await assertAdmin(ctx);
              const a = await privileged();
              const { data, error } = await a.rpc("delete_academic_year_contents", { _year: input.data.year_id });
              if (error || !data) throw new ActionError(error?.message ?? "Could not delete the year");
              const removed = data as unknown as { students: { user_id: string | null; photo_path: string | null }[]; proof_paths: string[]; exams_deleted: number };
              let cleanupFailed = 0;
              for (const student of removed.students) {
                if (student.photo_path) {
                  const { error } = await a.storage.from("media").remove([student.photo_path]);
                  if (error) cleanupFailed++;
                }
                if (student.user_id) {
                  const { error } = await a.auth.admin.deleteUser(student.user_id);
                  if (error) cleanupFailed++;
                }
              }
              if (removed.proof_paths.length) {
                const { error } = await a.storage.from("payment-proofs").remove(removed.proof_paths);
                if (error) cleanupFailed++;
              }
              await audit(userId, "delete_academic_year", "academic_years", input.data.year_id, removed, null);
              return json({ data: { students_deleted: removed.students.length, exams_deleted: removed.exams_deleted, cleanup_failed: cleanupFailed } });
            }

            case "deleteStudent": {
              await assertCan(ctx, "students", "delete");
              await assertStudent(ctx, input.data.student_id);
              const a = await privileged();
              const { data: removed, error } = await a.rpc("delete_student_record", { _student: input.data.student_id });
              if (error || !removed) throw new ActionError(error?.message ?? "Could not delete the student");
              const r = removed as { user_id: string | null; reg_no: string; photo_path: string | null };
              if (r.photo_path) await a.storage.from("media").remove([r.photo_path]);
              if (r.user_id) await a.auth.admin.deleteUser(r.user_id);
              await audit(userId, "delete_student", "students", input.data.student_id, r, null);
              return json({ data: { reg_no: r.reg_no } });
            }

            case "setStudentStatus": {
              await assertCan(ctx, "students", "edit");
              await assertStudent(ctx, input.data.student_id);
              const a = await privileged();
              const { data: student } = await a.from("students").select("*").eq("id", input.data.student_id).single();
              if (!student) throw new ActionError("Student not found", 404);
              if (student.status === "graduated" && input.data.status !== "graduated") throw new ActionError("Graduated students cannot be reactivated.");
              const { error } = await a.from("students").update({
                status: input.data.status,
                graduated_at: input.data.status === "graduated" ? new Date().toISOString() : null,
                updated_at: new Date().toISOString(),
              }).eq("id", student.id);
              if (error) throw new ActionError(error.message);
              if (student.user_id) {
                await a.from("profiles").update({ status: input.data.status }).eq("id", student.user_id);
                const { error: banError } = await a.auth.admin.updateUserById(student.user_id, { ban_duration: input.data.status === "active" ? "none" : BAN });
                if (banError) throw new ActionError(`Status saved but sign-in could not be blocked: ${banError.message}`);
                if (input.data.status !== "active") await a.auth.admin.signOut(student.user_id).catch(() => undefined);
              }
              await a.from("notifications").insert({
                user_id: userId,
                title: input.data.status === "suspended" ? "Student suspended" : input.data.status === "graduated" ? "Student graduated" : "Student reactivated",
                body: `${student.first_name} ${student.second_name} — ${student.reg_no}`,
                link: `/app/students/${student.id}`,
              });
              await audit(userId, `student_${input.data.status}`, "students", student.id, { status: student.status }, { status: input.data.status });
              return json({ data: { ok: true } });
            }

            case "setTeacherActive": {
              await assertCan(ctx, "teachers", "delete");
              await assertTeacher(ctx, input.data.teacher_id);
              const a = await privileged();
              const { data: teacher } = await a.from("teachers").select("*").eq("id", input.data.teacher_id).single();
              if (!teacher) throw new ActionError("Teacher not found", 404);
              await a.from("teachers").update({ active: input.data.active, updated_at: new Date().toISOString() }).eq("id", teacher.id);
              await a.from("profiles").update({ status: input.data.active ? "active" : "suspended" }).eq("id", teacher.user_id);
              const { error } = await a.auth.admin.updateUserById(teacher.user_id, { ban_duration: input.data.active ? "none" : BAN });
              if (error) throw new ActionError(error.message);
              await audit(userId, input.data.active ? "teacher_activate" : "teacher_deactivate", "teachers", teacher.id, { active: teacher.active }, { active: input.data.active });
              return json({ data: { ok: true } });
            }

            case "resetUserPassword": {
              if (input.data.kind === "headmaster") await assertAdmin(ctx);
              else await assertCan(ctx, input.data.kind === "teacher" ? "teachers" : "students", "edit");
              const a = await privileged();
              const { data: targetRole } = await a.from("user_roles").select("role").eq("user_id", input.data.user_id).eq("role", input.data.kind).maybeSingle();
              if (!targetRole) throw new ActionError("The account type does not match.", 403);
              if (input.data.kind === "student") {
                const { data: student } = await a.from("students").select("id").eq("user_id", input.data.user_id).maybeSingle();
                if (!student) throw new ActionError("Student not found", 404);
                await assertStudent(ctx, student.id);
              } else if (input.data.kind === "teacher") {
                const { data: teacher } = await a.from("teachers").select("id").eq("user_id", input.data.user_id).maybeSingle();
                if (!teacher) throw new ActionError("Teacher not found", 404);
                await assertTeacher(ctx, teacher.id);
              }
              const { data: isAdmin } = await a.rpc("has_role", { _user_id: input.data.user_id, _role: "admin" });
              if (isAdmin) throw new ActionError("Administrator passwords cannot be reset here.", 403);
              const { error } = await a.auth.admin.updateUserById(input.data.user_id, { password: input.data.password });
              if (error) throw new ActionError(error.message);
              await a.from("profiles").update({ must_change_password: input.data.kind === "student" }).eq("id", input.data.user_id);
              await audit(userId, "reset_password", "profiles", input.data.user_id, null, null);
              return json({ data: { ok: true } });
            }

            case "createHeadmaster": {
              await assertAdmin(ctx);
              const a = await privileged();
              const { data: assigned, error: assignmentError } = await a.from("headmaster_departments").select("user_id").eq("department", input.data.department).maybeSingle();
              if (assignmentError) throw new ActionError("Could not check the department assignment.");
              if (assigned) throw new ActionError("This department already has a headmaster.", 409);
              const { data: created, error } = await a.auth.admin.createUser({
                email: input.data.email,
                password: input.data.password,
                email_confirm: true,
                app_metadata: { initial_role: "headmaster" },
                user_metadata: { full_name: input.data.full_name },
              });
              if (error || !created.user) throw new ActionError(error?.message ?? "Could not create account");
              try {
                await setRole(created.user.id, "headmaster");
                const { error } = await a.from("headmaster_departments").insert({ user_id: created.user.id, department: input.data.department });
                if (error) throw new ActionError(error.code === "23505" ? "This department already has a headmaster." : error.message, 409);
              } catch (error) {
                await a.auth.admin.deleteUser(created.user.id);
                throw error;
              }
              await audit(userId, "create_headmaster", "user_roles", created.user.id, null, { email: input.data.email, department: input.data.department });
              return json({ data: { id: created.user.id } });
            }

            case "listHeadmasters": {
              await assertAdmin(ctx);
              const a = await privileged();
              const { data: roles } = await a.from("user_roles").select("user_id").eq("role", "headmaster");
              const ids = (roles ?? []).map((role) => role.user_id);
              if (!ids.length) return json({ data: [] });
              const { data: profiles } = await a.from("profiles").select("id, full_name, email, status, created_at").in("id", ids);
              const { data: assignments } = await a.from("headmaster_departments").select("user_id, department").in("user_id", ids);
              return json({ data: (profiles ?? []).map((p) => ({ ...p, department: assignments?.find((h) => h.user_id === p.id)?.department ?? null })) });
            }

            case "setHeadmasterStatus": {
              await assertAdmin(ctx);
              const a = await privileged();
              await a.from("profiles").update({ status: input.data.active ? "active" : "suspended" }).eq("id", input.data.user_id);
              const { error } = await a.auth.admin.updateUserById(input.data.user_id, { ban_duration: input.data.active ? "none" : BAN });
              if (error) throw new ActionError(error.message);
              await audit(userId, input.data.active ? "headmaster_activate" : "headmaster_suspend", "profiles", input.data.user_id, null, null);
              return json({ data: { ok: true } });
            }

            case "sendFeeReminders": {
              await assertCan(ctx, "fees", "edit");
              await assertDepartment(ctx, input.data.department);
              const a = await privileged();
              const { data: students } = await a.from("students").select("id, user_id, first_name, reg_no").eq("department", input.data.department).eq("status", "active");
              let sent = 0;
              let skipped = 0;
              let failed = 0;
              for (const student of students ?? []) {
                await a.rpc("ensure_fee_periods", { _student: student.id });
                const { data: periods } = await a.from("fee_periods").select("amount_due, amount_paid").eq("student_id", student.id);
                const outstanding = (periods ?? []).reduce((total, period) => total + Number(period.amount_due) - Number(period.amount_paid), 0);
                if (outstanding <= 0) continue;
                if (!student.user_id) { failed++; continue; }
                const { error: reminderError } = await a.from("reminders").insert({ student_id: student.id, sent_by: userId, channel: "in_app", delivery_status: "delivered" });
                if (reminderError) {
                  if (reminderError.code === "23505") skipped++;
                  else failed++;
                  continue;
                }
                const { error: notificationError } = await a.from("notifications").insert({
                  user_id: student.user_id,
                  title: "School fee reminder",
                  body: `You have an outstanding balance of ₦${outstanding.toLocaleString("en-NG")}. Please make a payment.`,
                  link: "/app/student/fees",
                });
                if (notificationError) {
                  failed++;
                  await a.from("reminders").update({ delivery_status: "failed", error: notificationError.message }).eq("student_id", student.id).eq("sent_on", new Date().toISOString().slice(0, 10)).eq("channel", "in_app");
                } else sent++;
              }
              await audit(userId, "send_fee_reminders", "reminders", null, null, { department: input.data.department, sent, skipped, failed });
              return json({ data: { sent, skipped, failed, externalChannel: "not_configured" } });
            }

            case "resetAllStudentPasswords": {
              await assertCan(ctx, "students", "edit");
              const a = await privileged();
              const { data: visible, error } = await ctx.supabase.from("students").select("user_id").neq("status", "graduated").not("user_id", "is", null);
              const rows = visible;
              if (error) throw new ActionError(error.message);
              let done = 0;
              let failed = 0;
              const ids = (rows ?? []).map((row) => row.user_id as string);
              for (let i = 0; i < ids.length; i += 10) {
                const results = await Promise.all(ids.slice(i, i + 10).map((uid) => a.auth.admin.updateUserById(uid, { password: STUDENT_INITIAL_PASSWORD })));
                results.forEach((result) => result.error ? failed++ : done++);
              }
              await audit(userId, "reset_all_student_passwords", "profiles", null, null, { done, failed });
              return json({ data: { done, failed } });
            }
          }
        } catch (error) {
          const status = error instanceof ActionError ? error.status : 400;
          const message = error instanceof Error ? error.message : "The server could not complete this action.";
          return json({ error: message }, status);
        }
      },
    },
  },
});
