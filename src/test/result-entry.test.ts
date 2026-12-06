import { describe, expect, it } from "vitest";
import { markNumbers, updateMarkEntry } from "@/lib/result-entry";
import { sheetIsComplete, examSheets } from "@/lib/exam-workflow";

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
  it("requires both marks for every student before submitting one sheet", () => {
    expect(sheetIsComplete([{ ca: "20", exam: "50" }, { ca: "0", exam: "" }], 40, 60)).toBe(false);
    expect(sheetIsComplete([{ ca: "20", exam: "50" }, { ca: "0", exam: "0" }], 40, 60)).toBe(true);
    expect(sheetIsComplete([{ ca: "41", exam: "50" }], 40, 60)).toBe(false);
  });
  it("offers all assigned class-subject sheets in the exam department", () => {
    const assignments = [
      { academic_year_id: "2022", subject_id: "fiqh", academic_years: { name: "2022" }, subjects: { name: "Fiqh", department: "islamiyya" } },
      { academic_year_id: "2022", subject_id: "hadith", academic_years: { name: "2022" }, subjects: { name: "Hadith", department: "islamiyya" } },
      { academic_year_id: "2023", subject_id: "arabic", academic_years: { name: "2023" }, subjects: { name: "Arabic", department: "islamiyya" } },
      { academic_year_id: "2023", subject_id: "quran", subjects: { name: "Quran", department: "tahfiz" } },
    ];
    expect(examSheets(assignments, { department: "islamiyya", class_year_ids: ["2022", "2023"] }).map((s) => `${s.className} ${s.subjectName}`)).toEqual(["2022 Fiqh", "2022 Hadith", "2023 Arabic"]);
  });
});