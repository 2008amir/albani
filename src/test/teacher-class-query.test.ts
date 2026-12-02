import { describe, expect, it, vi } from "vitest";
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
import { teacherClassQuery } from "@/lib/teacher-class-query";

describe("teacher roster access", () => {
  it("keeps an unassigned class denied rather than returning a student list", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { message: "You are not assigned to this class" } });
    const options = teacherClassQuery("tahfiz", "11111111-1111-4111-8111-111111111111");
    const run = options.queryFn;
    if (typeof run !== "function") throw new Error("Missing roster fetcher");
    await expect(run({} as Parameters<typeof run>[0])).rejects.toThrow("You are not assigned to this class");
    expect(rpc).toHaveBeenCalledWith("teacher_class_students", { _department: "tahfiz", _year: "11111111-1111-4111-8111-111111111111" });
  });
});