import { describe, expect, it } from "vitest";
import { deleteAcademicYearSchema } from "@/lib/portal-actions";
import { portalActionError } from "@/lib/portal-api";

describe("year deletion safeguards", () => {
  it("requires explicit confirmation to delete a year and its contents", () => {
    const year_id = "10000000-0000-4000-8000-000000000001";
    expect(deleteAcademicYearSchema.safeParse({ year_id }).success).toBe(false);
    expect(deleteAcademicYearSchema.safeParse({ year_id, confirmed: false }).success).toBe(false);
    expect(deleteAcademicYearSchema.safeParse({ year_id, confirmed: true }).success).toBe(true);
  });
  it("explains an outdated hosted deletion action while preserving permission failures", () => {
    expect(portalActionError("deleteAcademicYear", "Please check the information and try again.")).toContain("Publish the updated Lovable app");
    expect(portalActionError("deleteAcademicYear", "Not authorized")).toBe("Not authorized");
  });
});