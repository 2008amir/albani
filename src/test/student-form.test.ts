import { describe, expect, it } from "vitest";
import { studentFormSchema } from "@/lib/student-form";

const full = {
  first_name: "Aisha", second_name: "Bello", other_name: "", date_of_birth: "2012-03-04", phone: "08012345678", email: "",
  guardian_name: "Musa Bello", guardian_phone: "08098765432", guardian_relationship: "Parent", guardian_address: "Katsina",
  address_line1: "12 Kofar Soro", address_line2: "", address_line3: "",
  parent_undertaking_name: "Musa Bello", parent_accepted: true, student_undertaking_name: "Aisha Bello", student_accepted: true,
};

describe("student profile form", () => {
  it("accepts a form with every required field and leaves optional ones empty", () => {
    const r = studentFormSchema.safeParse(full);
    expect(r.success).toBe(true);
    if (r.success) { expect(r.data.other_name).toBeNull(); expect(r.data.email).toBeNull(); }
  });
  it("rejects a missing required field", () => {
    expect(studentFormSchema.safeParse({ ...full, guardian_phone: " " }).success).toBe(false);
  });
  it("requires both undertakings to be accepted", () => {
    expect(studentFormSchema.safeParse({ ...full, parent_accepted: false }).success).toBe(false);
    expect(studentFormSchema.safeParse({ ...full, student_accepted: false }).success).toBe(false);
  });
});

import { undertakingHtml, parentPrefix } from "@/lib/student-form";
describe("undertakingHtml", () => {
  it("puts the fixed opening before the edited text", () => {
    expect(undertakingHtml(parentPrefix("Musa", "Ahmed Bello"), "<p>will obey.</p>")).toBe("<p>I, Musa, the parent/guardian of Ahmed Bello, will obey.</p>");
  });
});
