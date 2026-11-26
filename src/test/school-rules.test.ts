import { describe, expect, it } from "vitest";
import { gradeFor, regPrefix, studentEmail } from "@/lib/school";
import { allocateOldestFirst, summarize } from "@/lib/fees";

describe("grading scale", () => {
  it("70 and above is A", () => { expect(gradeFor(70)).toBe("A"); expect(gradeFor(100)).toBe("A"); });
  it("60–69 is B", () => { expect(gradeFor(60)).toBe("B"); expect(gradeFor(69)).toBe("B"); });
  it("50–59 is C", () => { expect(gradeFor(50)).toBe("C"); expect(gradeFor(59)).toBe("C"); });
  it("exactly 45 is D (school confirmed)", () => { expect(gradeFor(45)).toBe("D"); expect(gradeFor(49)).toBe("D"); });
  it("40–44 is E", () => { expect(gradeFor(40)).toBe("E"); expect(gradeFor(44)).toBe("E"); });
  it("below 40 is F", () => { expect(gradeFor(39.5)).toBe("F"); expect(gradeFor(0)).toBe("F"); });
});

describe("registration numbers", () => {
  it("uses MAKE / MAKI / MAKT prefixes", () => {
    expect(regPrefix("extra")).toBe("MAKE");
    expect(regPrefix("islamiyya")).toBe("MAKI");
    expect(regPrefix("tahfiz")).toBe("MAKT");
  });
  it("maps a registration number to one stable login identity", () => {
    expect(studentEmail("MAKE250001")).toBe(studentEmail(" make250001 "));
  });
});

describe("school fee ledger", () => {
  const periods = [
    { period_start: "2026-01-01", period_end: "2026-01-31", amount_due: 5000, amount_paid: 0 },
    { period_start: "2026-02-01", period_end: "2026-03-03", amount_due: 5000, amount_paid: 0 },
  ];
  it("a later payment clears the oldest outstanding month first", () => {
    const { allocations } = allocateOldestFirst(periods, 5000);
    expect(allocations).toEqual([{ period_start: "2026-01-01", amount: 5000 }]);
  });
  it("a partial payment leaves the remaining balance outstanding", () => {
    const after = [{ ...periods[0], amount_paid: 3000 }, periods[1]];
    expect(summarize(after, new Date("2026-02-15")).outstanding).toBe(7000);
  });
  it("missed months stay outstanding", () => {
    expect(summarize(periods, new Date("2026-02-15")).unpaidPeriods).toBe(2);
  });
});
