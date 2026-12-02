import { describe, expect, it } from "vitest";
import { teacherClasses } from "@/lib/teacher-classes";

describe("teacher dashboard classes", () => {
  it("shows all 20 assigned classes even without enrolled students", () => {
    const assignments = Array.from({ length: 20 }, (_, i) => ({ academic_year_id: String(i), subjects: { department: "islamiyya" }, academic_years: { name: `Class ${i + 1}` } }));
    expect(teacherClasses(assignments, [])).toHaveLength(20);
    expect(teacherClasses(assignments, []).at(-1)?.name).toBe("Class 20");
  });
  it("groups subjects by department and class and counts only matching students", () => {
    const assignment = { academic_year_id: "1", subjects: { department: "islamiyya" }, academic_years: { name: "Class 1" } };
    expect(teacherClasses([assignment, assignment], [{ department: "islamiyya", academic_year_id: "1" }, { department: "tahfiz", academic_year_id: "1" }])).toEqual([{ key: "islamiyya:1", name: "Class 1", dept: "islamiyya", count: 1 }]);
  });
});