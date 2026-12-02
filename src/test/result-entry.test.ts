import { describe, expect, it } from "vitest";
import { markNumbers, updateMarkEntry } from "@/lib/result-entry";

describe("teacher mark editing", () => {
  it("keeps both CA and Exam when changes share an older render", () => {
    const saved = { ca: "", exam: "" };
    const ca = updateMarkEntry({}, "student:subject", saved, "ca", "25");
    const both = updateMarkEntry(ca, "student:subject", saved, "exam", "50");
    expect(markNumbers(both["student:subject"] ?? saved)).toEqual({ ca: 25, exam: 50 });
  });
  it("preserves zero marks and represents missing marks as null for drafts", () => {
    expect(markNumbers({ ca: "0", exam: "" })).toEqual({ ca: 0, exam: null });
  });
});