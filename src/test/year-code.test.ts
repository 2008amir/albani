import { describe, expect, it } from "vitest";
import { REG_NO_RE, sanitizeYearCode, YEAR_CODE_RE } from "@/lib/school";

describe("academic year code", () => {
  it("accepts up to 3 letters or numbers", () => {
    expect(YEAR_CODE_RE.test("1")).toBe(true);
    expect(YEAR_CODE_RE.test("25")).toBe(true);
    expect(YEAR_CODE_RE.test("A1")).toBe(true);
    expect(YEAR_CODE_RE.test("ABC")).toBe(true);
  });
  it("rejects anything longer than 3 characters or non-alphanumeric", () => {
    expect(YEAR_CODE_RE.test("")).toBe(false);
    expect(YEAR_CODE_RE.test("2500")).toBe(false);
    expect(YEAR_CODE_RE.test("25-1")).toBe(false);
    expect(YEAR_CODE_RE.test("A B")).toBe(false);
  });
  it("keeps typed input inside the rule", () => {
    expect(sanitizeYearCode("a1!bcd")).toBe("A1B");
    expect(sanitizeYearCode("2 5")).toBe("25");
    expect(sanitizeYearCode("abcd")).toBe("ABC");
  });
});

describe("registration number", () => {
  it("accepts a code of 1 to 3 characters before the 4-digit sequence", () => {
    expect(REG_NO_RE.test("MAKIA0001")).toBe(true);
    expect(REG_NO_RE.test("MAKI250001")).toBe(true);
    expect(REG_NO_RE.test("MAKEA10001")).toBe(true);
    expect(REG_NO_RE.test("MAKTABC0001")).toBe(true);
  });
  it("rejects wrong department letters and wrong lengths", () => {
    expect(REG_NO_RE.test("MAKI2500")).toBe(false);
    expect(REG_NO_RE.test("MAKI25000001")).toBe(false);
    expect(REG_NO_RE.test("MAKI25-001")).toBe(false);
    expect(REG_NO_RE.test("MAKX250001")).toBe(false);
  });
});
