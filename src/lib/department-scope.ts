import { DEPARTMENTS, type Department } from "@/lib/school";

export const DEPARTMENT_MODULES = ["dashboard", "teachers", "students", "results", "fees", "registration_fees"];

type Scope = { primaryRole: string; headmasterDepartment: Department | null };

export function departmentOptions(me: Scope | null | undefined) {
  if (!me) return [];
  return me.primaryRole === "headmaster"
    ? DEPARTMENTS.filter((d) => d.value === me.headmasterDepartment)
    : DEPARTMENTS;
}

export function headmasterModuleAllowed(module: string, action: string) {
  return DEPARTMENT_MODULES.includes(module) || (module === "academic_years" && action === "view");
}