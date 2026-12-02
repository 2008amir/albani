import { queryOptions, useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Department } from "@/lib/school";
import { headmasterModuleAllowed } from "@/lib/department-scope";

export type Role = "admin" | "headmaster" | "teacher" | "student";
export type Me = {
  id: string;
  email: string | null;
  roles: Role[];
  primaryRole: Role;
  headmasterDepartment: Department | null;
  profile: { full_name: string; status: string; must_change_password: boolean; username: string | null } | null;
  permissions: Record<string, boolean>; // "module:action"
  teacher: { id: string; full_name: string; departments: Department[] } | null;
  student: any | null;
};

export const meQuery = queryOptions({
  queryKey: ["me"],
  staleTime: 60_000,
  queryFn: async (): Promise<Me | null> => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return null;
    const id = u.user.id;
    const [roles, profile] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", id),
      supabase.from("profiles").select("full_name, status, must_change_password, username").eq("id", id).maybeSingle(),
    ]);
    const r = (roles.data ?? []).map((x) => x.role as Role);
    const primaryRole: Role = r.includes("admin") ? "admin" : r.includes("headmaster") ? "headmaster" : r.includes("teacher") ? "teacher" : "student";
    let permissions: Record<string, boolean> = {};
    let headmasterDepartment: Department | null = null;
    if (primaryRole === "headmaster") {
      const [perms, assignment] = await Promise.all([
        supabase.from("headmaster_permissions").select("module, action, allowed"),
        supabase.from("headmaster_departments").select("department").eq("user_id", id).maybeSingle(),
      ]);
      headmasterDepartment = assignment.data?.department ?? null;
      permissions = Object.fromEntries((perms.data ?? []).map((p) => [`${p.module}:${p.action}`, p.allowed]));
    }
    let teacher: Me["teacher"] = null;
    if (primaryRole === "teacher") {
      const { data } = await supabase.from("teachers").select("id, full_name, teacher_departments(department)").eq("user_id", id).maybeSingle();
      if (data) teacher = { id: data.id, full_name: data.full_name, departments: (data.teacher_departments ?? []).map((d: any) => d.department) };
    }
    let student = null;
    if (primaryRole === "student") {
      const { data } = await supabase.from("students").select("*, academic_years(name)").eq("user_id", id).maybeSingle();
      student = data;
    }
    return { id, email: u.user.email ?? null, roles: r, primaryRole, headmasterDepartment, profile: profile.data, permissions, teacher, student };
  },
});

export const useMe = () => useQuery(meQuery);

export function canDo(me: Me | null | undefined, module: string, action: string) {
  if (!me) return false;
  if (me.primaryRole === "admin") return true;
  if (me.primaryRole === "headmaster") return !!me.headmasterDepartment && headmasterModuleAllowed(module, action) && !!me.permissions[`${module}:${action}`];
  return false;
}
