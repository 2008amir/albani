import { describe, expect, it } from "vitest";
import { ID_PHOTO_WIDTH, ID_QR_SIZE, studentQrUrl } from "@/lib/student-qr";

describe("student ID QR", () => {
  it("keeps the QR at 58.8px while the passport photo is enlarged 1.35x to 94.5px", () => {
    expect(ID_PHOTO_WIDTH).toBe(94.5);
    expect(ID_QR_SIZE).toBeCloseTo(58.8);
  });
  it("opens the exact registration page on the current website domain", () => {
    expect(studentQrUrl("https://school.example", "MAKI250001")).toBe("https://school.example/qr/MAKI250001");
    expect(studentQrUrl("https://another.example", " makt260002 ")).toBe("https://another.example/qr/MAKT260002");
  });
});