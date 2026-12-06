import { markNumbers, type MarkEntry } from "./result-entry";

export function sheetIsComplete(entries: MarkEntry[], caMax: number, examMax: number) {
  return entries.length > 0 && entries.every((entry) => {
    const { ca, exam } = markNumbers(entry);
    return ca !== null && exam !== null && Number.isFinite(ca) && Number.isFinite(exam) && ca >= 0 && ca <= caMax && exam >= 0 && exam <= examMax;
  });
}

export function examSheets(assignments: any[], exam: { department: string; class_year_ids: string[] }) {
  return assignments.filter((a) => exam.class_year_ids.includes(a.academic_year_id) && a.subjects?.department === exam.department)
    .map((a) => ({ year: a.academic_year_id as string, subject: a.subject_id as string, className: a.academic_years?.name ?? "Class", subjectName: a.subjects.name as string }));
}