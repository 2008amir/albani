type Assignment = {
  academic_year_id: string;
  subjects: { department: string } | null;
  academic_years: { name: string } | null;
};
type StudentClass = { department: string; academic_year_id: string };

/** Assignments define the class list; enrolled students only supply counts. */
export function teacherClasses(assignments: Assignment[], students: StudentClass[]) {
  const classes = new Map<string, { key: string; name: string; dept: string; count: number }>();
  for (const assignment of assignments) {
    if (!assignment.subjects || !assignment.academic_years) continue;
    const dept = assignment.subjects.department;
    const key = `${dept}:${assignment.academic_year_id}`;
    if (!classes.has(key)) classes.set(key, { key, name: assignment.academic_years.name, dept, count: 0 });
  }
  for (const student of students) {
    const entry = classes.get(`${student.department}:${student.academic_year_id}`);
    if (entry) entry.count++;
  }
  return [...classes.values()];
}