import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { studentEmail, STUDENT_INITIAL_PASSWORD } from "@/lib/school";

type Ctx = { supabase: any; userId: string };

async function assertCan(ctx: Ctx, module: string, action: string) {
  const { data, error } = await ctx.supabase.rpc("can", { _uid: ctx.userId, _module: module, _action: action });
  if (error) throw new Error(error.message);
  if (!data) throw new Error("You do not have permission to do this.");
}
async function assertAdmin(ctx: Ctx) {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (!data) throw new Error("Only administrators can do this.");
}
async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}
async function audit(actor: string, action: string, table: string, recordId: string | null, oldV: unknown, newV: unknown) {
  const a = await admin();
  await a.from("audit_logs").insert({ actor_id: actor, action, table_name: table, record_id: recordId, old_value: oldV as any, new_value: newV as any });
}
const BAN = "876000h";

/** New auth users default to the student role (DB trigger); staff accounts get their real role here. */
async function setRole(uid: string, role: "teacher" | "headmaster") {
  const a = await admin();
  const { error } = await a.from("user_roles").insert({ user_id: uid, role });
  if (error && error.code !== "23505") throw new Error(error.message);
  await a.from("user_roles").delete().eq("user_id", uid).eq("role", "student");
}
const dept = z.enum(["islamiyya", "tahfiz", "extra"]);

export const createTeacher = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z.object({
      full_name: z.string().trim().min(3).max(120),
      username: z.string().trim().toLowerCase().regex(/^[a-z0-9._-]{3,32}$/, "Username: 3–32 letters, numbers, . _ -"),
      email: z.string().trim().toLowerCase().email().max(255),
      password: z.string().min(8, "Password must be at least 8 characters").max(72),
      departments: z.array(dept).min(1, "Choose at least one category"),
    }).parse(i))
  .handler(async ({ data, context }) => {
    await assertCan(context, "teachers", "add");
    const a = await admin();
    const { data: dupe } = await a.from("teachers").select("id, username, email").or(`username.eq.${data.username},email.eq.${data.email}`);
    if (dupe && dupe.length) throw new Error(dupe[0]!.username === data.username ? "That username is already taken." : "That email is already in use.");
    const { data: created, error } = await a.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
      app_metadata: { initial_role: "teacher" },
      user_metadata: { full_name: data.full_name, username: data.username },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Could not create the account");
    const uid = created.user.id;
    try { await setRole(uid, "teacher"); } catch (e) { await a.auth.admin.deleteUser(uid); throw e; }
    const { data: t, error: tErr } = await a.from("teachers").insert({ user_id: uid, full_name: data.full_name, username: data.username, email: data.email }).select().single();
    if (tErr || !t) { await a.auth.admin.deleteUser(uid); throw new Error(tErr?.message ?? "Could not save teacher"); }
    const { error: dErr } = await a.from("teacher_departments").insert(data.departments.map((d) => ({ teacher_id: t.id, department: d })));
    if (dErr) { await a.from("teachers").delete().eq("id", t.id); await a.auth.admin.deleteUser(uid); throw new Error(dErr.message); }
    await a.from("notifications").insert([
      { user_id: uid, title: "Welcome to Albani Katsina", body: "Your teacher account has been created.", link: "/app" },
      { user_id: context.userId, title: "Teacher account created", body: `${data.full_name} (${data.username}) can now sign in.`, link: `/app/teachers/${t.id}` },
    ]);
    await audit(context.userId, "create_teacher", "teachers", t.id, null, { ...t, departments: data.departments });
    return { id: t.id, username: data.username, email: data.email };
  });

export const createStudent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) =>
    z.object({
      first_name: z.string().trim().min(1).max(60),
      second_name: z.string().trim().min(1).max(60),
      other_name: z.string().trim().max(60).optional().default(""),
      department: dept,
      academic_year_id: z.string().uuid(),
      phone: z.string().trim().max(20).regex(/^[0-9+\s-]*$/, "Invalid phone number").optional().default(""),
    }).parse(i))
  .handler(async ({ data, context }) => {
    await assertCan(context, "students", "add");
    const a = await admin();
    const { data: regNo, error: rErr } = await a.rpc("next_reg_no", { _dept: data.department, _year: data.academic_year_id });
    if (rErr || !regNo) throw new Error(rErr?.message ?? "Could not generate registration number");
    const fullName = [data.first_name, data.second_name, data.other_name].filter(Boolean).join(" ");
    const { data: created, error } = await a.auth.admin.createUser({
      email: studentEmail(regNo), password: STUDENT_INITIAL_PASSWORD, email_confirm: true,
      app_metadata: { initial_role: "student" },
      user_metadata: { full_name: fullName, username: regNo.toLowerCase(), must_change_password: true },
    });
    if (error || !created.user) {
      await a.rpc("release_reg_no", { _dept: data.department, _year: data.academic_year_id, _reg: regNo });
      throw new Error(error?.message ?? "Could not create the student account");
    }
    const uid = created.user.id;
    const { data: s, error: sErr } = await a.from("students").insert({
      user_id: uid, reg_no: regNo, first_name: data.first_name, second_name: data.second_name,
      other_name: data.other_name || null, department: data.department, academic_year_id: data.academic_year_id, phone: data.phone || null,
    }).select().single();
    if (sErr || !s) {
      await a.auth.admin.deleteUser(uid);
      await a.rpc("release_reg_no", { _dept: data.department, _year: data.academic_year_id, _reg: regNo });
      throw new Error(sErr?.message ?? "Could not save student");
    }
    await a.from("student_enrollments").insert({ student_id: s.id, academic_year_id: data.academic_year_id });
    await a.from("notifications").insert({ user_id: context.userId, title: "Student registered", body: `${fullName} — ${regNo}`, link: `/app/students/${s.id}` });
    await audit(context.userId, "create_student", "students", s.id, null, s);
    return { id: s.id, reg_no: regNo };
  });

export const setStudentStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ student_id: z.string().uuid(), status: z.enum(["active", "suspended", "graduated"]) }).parse(i))
  .handler(async ({ data, context }) => {
    await assertCan(context, "students", "edit");
    const a = await admin();
    const { data: s } = await a.from("students").select("*").eq("id", data.student_id).single();
    if (!s) throw new Error("Student not found");
    if (s.status === "graduated" && data.status !== "graduated") throw new Error("Graduated students cannot be reactivated.");
    const { error } = await a.from("students").update({
      status: data.status, graduated_at: data.status === "graduated" ? new Date().toISOString() : null, updated_at: new Date().toISOString(),
    }).eq("id", s.id);
    if (error) throw new Error(error.message);
    if (s.user_id) {
      await a.from("profiles").update({ status: data.status }).eq("id", s.user_id);
      // Banning blocks new sign-ins and token refresh; RLS checks the status on every request.
      const { error: bErr } = await a.auth.admin.updateUserById(s.user_id, { ban_duration: data.status === "active" ? "none" : BAN });
      if (bErr) throw new Error(`Status saved but sign-in could not be blocked: ${bErr.message}`);
      if (data.status !== "active") await a.auth.admin.signOut(s.user_id).catch(() => undefined);
    }
    await a.from("notifications").insert({
      user_id: context.userId,
      title: data.status === "suspended" ? "Student suspended" : data.status === "graduated" ? "Student graduated" : "Student reactivated",
      body: `${s.first_name} ${s.second_name} — ${s.reg_no}`, link: `/app/students/${s.id}`,
    });
    await audit(context.userId, `student_${data.status}`, "students", s.id, { status: s.status }, { status: data.status });
    return { ok: true };
  });

export const setTeacherActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ teacher_id: z.string().uuid(), active: z.boolean() }).parse(i))
  .handler(async ({ data, context }) => {
    await assertCan(context, "teachers", "delete");
    const a = await admin();
    const { data: t } = await a.from("teachers").select("*").eq("id", data.teacher_id).single();
    if (!t) throw new Error("Teacher not found");
    await a.from("teachers").update({ active: data.active, updated_at: new Date().toISOString() }).eq("id", t.id);
    await a.from("profiles").update({ status: data.active ? "active" : "suspended" }).eq("id", t.user_id);
    const { error } = await a.auth.admin.updateUserById(t.user_id, { ban_duration: data.active ? "none" : BAN });
    if (error) throw new Error(error.message);
    await audit(context.userId, data.active ? "teacher_activate" : "teacher_deactivate", "teachers", t.id, { active: t.active }, { active: data.active });
    return { ok: true };
  });

export const resetUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ user_id: z.string().uuid(), password: z.string().min(8).max(72), kind: z.enum(["teacher", "student", "headmaster"]) }).parse(i))
  .handler(async ({ data, context }) => {
    if (data.kind === "headmaster") await assertAdmin(context);
    else await assertCan(context, data.kind === "teacher" ? "teachers" : "students", "edit");
    const a = await admin();
    const { data: isAdmin } = await a.rpc("has_role", { _user_id: data.user_id, _role: "admin" });
    if (isAdmin) throw new Error("Administrator passwords cannot be reset here.");
    const { error } = await a.auth.admin.updateUserById(data.user_id, { password: data.password });
    if (error) throw new Error(error.message);
    await a.from("profiles").update({ must_change_password: data.kind === "student" }).eq("id", data.user_id);
    await audit(context.userId, "reset_password", "profiles", data.user_id, null, null);
    return { ok: true };
  });

export const createHeadmaster = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({
    full_name: z.string().trim().min(3).max(120), email: z.string().trim().toLowerCase().email(), password: z.string().min(8).max(72),
  }).parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const a = await admin();
    const { data: created, error } = await a.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
      app_metadata: { initial_role: "headmaster" }, user_metadata: { full_name: data.full_name },
    });
    if (error || !created.user) throw new Error(error?.message ?? "Could not create account");
    try { await setRole(created.user.id, "headmaster"); } catch (e) { await a.auth.admin.deleteUser(created.user.id); throw e; }
    await audit(context.userId, "create_headmaster", "user_roles", created.user.id, null, { email: data.email });
    return { id: created.user.id };
  });

export const listHeadmasters = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const a = await admin();
    const { data: roles } = await a.from("user_roles").select("user_id").eq("role", "headmaster");
    const ids = (roles ?? []).map((r) => r.user_id);
    if (!ids.length) return [];
    const { data: profs } = await a.from("profiles").select("id, full_name, email, status, created_at").in("id", ids);
    return profs ?? [];
  });

export const setHeadmasterStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ user_id: z.string().uuid(), active: z.boolean() }).parse(i))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const a = await admin();
    await a.from("profiles").update({ status: data.active ? "active" : "suspended" }).eq("id", data.user_id);
    const { error } = await a.auth.admin.updateUserById(data.user_id, { ban_duration: data.active ? "none" : BAN });
    if (error) throw new Error(error.message);
    await audit(context.userId, data.active ? "headmaster_activate" : "headmaster_suspend", "profiles", data.user_id, null, null);
    return { ok: true };
  });

/** In-app reminders to students with outstanding school fees. No external SMS/email provider is configured. */
export const sendFeeReminders = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => z.object({ department: dept }).parse(i))
  .handler(async ({ data, context }) => {
    await assertCan(context, "fees", "edit");
    const a = await admin();
    const { data: students } = await a.from("students").select("id, user_id, first_name, reg_no").eq("department", data.department).eq("status", "active");
    let sent = 0, skipped = 0, failed = 0;
    for (const s of students ?? []) {
      await a.rpc("ensure_fee_periods", { _student: s.id });
      const { data: periods } = await a.from("fee_periods").select("amount_due, amount_paid").eq("student_id", s.id);
      const outstanding = (periods ?? []).reduce((t, p) => t + (Number(p.amount_due) - Number(p.amount_paid)), 0);
      if (outstanding <= 0) continue;
      if (!s.user_id) { failed++; continue; }
      const { error: rErr } = await a.from("reminders").insert({ student_id: s.id, sent_by: context.userId, channel: "in_app", delivery_status: "delivered" });
      if (rErr) { if (rErr.code === "23505") skipped++; else failed++; continue; }
      const { error: nErr } = await a.from("notifications").insert({
        user_id: s.user_id, title: "School fee reminder",
        body: `You have an outstanding balance of ₦${outstanding.toLocaleString("en-NG")}. Please make a payment.`, link: "/app/student/fees",
      });
      if (nErr) { failed++; await a.from("reminders").update({ delivery_status: "failed", error: nErr.message }).eq("student_id", s.id).eq("sent_on", new Date().toISOString().slice(0, 10)).eq("channel", "in_app"); }
      else sent++;
    }
    await audit(context.userId, "send_fee_reminders", "reminders", null, null, { department: data.department, sent, skipped, failed });
    return { sent, skipped, failed, externalChannel: "not_configured" as const };
  });

/** Resets every student account (active or suspended, not graduated) to the general initial password. */
export const resetAllStudentPasswords = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertCan(context, "students", "edit");
    const a = await admin();
    const { data: rows, error } = await a.from("students").select("user_id").neq("status", "graduated").not("user_id", "is", null);
    if (error) throw new Error(error.message);
    let done = 0; let failed = 0;
    const ids = (rows ?? []).map((r: any) => r.user_id as string);
    for (let i = 0; i < ids.length; i += 10) {
      const batch = ids.slice(i, i + 10);
      const res = await Promise.all(batch.map((uid) => a.auth.admin.updateUserById(uid, { password: STUDENT_INITIAL_PASSWORD })));
      res.forEach((r) => (r.error ? failed++ : done++));
    }
    await audit(context.userId, "reset_all_student_passwords", "profiles", null, null, { done, failed });
    return { done, failed };
  });
