import { describe, expect, it } from "vitest";
import { isCompletedStudentProfile } from "@/lib/updated-students";

const form = {
  first_name: "Aisha", second_name: "Bello", other_name: null,
  date_of_birth: "2012-03-04", phone: "08012345678", email: null,
  guardian_name: "Musa", guardian_phone: "08098765432", guardian_relationship: "Parent",
  guardian_address: "Katsina", address_line1: "12 Katsina", address_line2: null, address_line3: null,
  parent_undertaking_name: "Musa", parent_accepted: true,
  student_undertaking_name: "Aisha Bello", student_accepted: true,
};

describe("Updated Students eligibility", () => {
  it("includes a completed profile without an optional photo", () => {
    expect(isCompletedStudentProfile(form)).toBe(true);
  });
  it("excludes a student who has not submitted a profile", () => {
    expect(isCompletedStudentProfile(null)).toBe(false);
  });
  it("excludes an incomplete profile", () => {
    expect(isCompletedStudentProfile({ ...form, phone: "" })).toBe(false);
  });
  it("requires accepted parent and student undertakings", () => {
    expect(isCompletedStudentProfile({ ...form, parent_accepted: false })).toBe(false);
    expect(isCompletedStudentProfile({ ...form, student_accepted: false })).toBe(false);
  });
});