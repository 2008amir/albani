import { describe, expect, it } from "vitest";
import { departmentOptions, headmasterModuleAllowed } from "@/lib/department-scope";
import { createHeadmasterSchema } from "@/lib/portal-actions";

describe("Department boundaries", () => {
  it("shows administrators all three payment departments", () => {
    expect(departmentOptions({ primaryRole: "admin", headmasterDepartment: null }).map((d) => d.value)).toEqual(["islamiyya", "tahfiz", "extra"]);
  });
  it("shows a Tahfiz headmaster only Tahfiz", () => {
    expect(departmentOptions({ primaryRole: "headmaster", headmasterDepartment: "tahfiz" }).map((d) => d.value)).toEqual(["tahfiz"]);
  });
  it("gives an unassigned headmaster no department", () => {
    expect(departmentOptions({ primaryRole: "headmaster", headmasterDepartment: null })).toEqual([]);
  });
  it("requires a valid department when creating a headmaster", () => {
    const account = { full_name: "Test Headmaster", email: "test@example.com", password: "test-password-only" };
    expect(createHeadmasterSchema.safeParse(account).success).toBe(false);
    expect(createHeadmasterSchema.safeParse({ ...account, department: "tahfiz" }).success).toBe(true);
    expect(createHeadmasterSchema.safeParse({ ...account, department: "other" }).success).toBe(false);
  });
  it("allows department results but not school-wide website editing", () => {
    expect(headmasterModuleAllowed("results", "add")).toBe(true);
    expect(headmasterModuleAllowed("news", "edit")).toBe(false);
    expect(headmasterModuleAllowed("academic_years", "edit")).toBe(false);
  });
});