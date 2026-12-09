import { describe, expect, it } from "vitest";
import { filterStaffCards, staffPhoneSchema, staffQrUrl } from "@/lib/staff-card";

const rows = [
  { full_name: "Admin One", staff_no: "STF0001", departments: [] },
  { full_name: "Musa Teacher", staff_no: "STF0002", departments: ["islamiyya" as const, "tahfiz" as const] },
  { full_name: "Head Extra", staff_no: "STF0003", departments: ["extra" as const] },
];

describe("staff ID cards", () => {
  it("shows all staff with no department filter", () => expect(filterStaffCards(rows, "all", "")).toHaveLength(3));
  it("the department filter keeps only that department's staff", () => {
    expect(filterStaffCards(rows, "tahfiz", "").map((r) => r.staff_no)).toEqual(["STF0002"]);
    expect(filterStaffCards(rows, "extra", "").map((r) => r.staff_no)).toEqual(["STF0003"]);
  });
  it("searches by name or ID number", () => {
    expect(filterStaffCards(rows, "all", "stf0003")).toHaveLength(1);
    expect(filterStaffCards(rows, "all", "musa")).toHaveLength(1);
  });
  it("QR opens the staff page for the ID number", () => expect(staffQrUrl("https://x.test", " stf0007 ")).toBe("https://x.test/qr/staff/STF0007"));
  it("phone is optional but must be a phone number", () => {
    expect(staffPhoneSchema.safeParse("").success).toBe(true);
    expect(staffPhoneSchema.safeParse("0803 000 0000").success).toBe(true);
    expect(staffPhoneSchema.safeParse("call me").success).toBe(false);
  });
});
