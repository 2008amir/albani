export type MarkEntry = { ca: string; exam: string };

/** Merge one mark without losing another mark entered in the same render. */
export function updateMarkEntry(edits: Record<string, MarkEntry>, key: string, saved: MarkEntry, field: keyof MarkEntry, value: string) {
  return { ...edits, [key]: { ...(edits[key] ?? saved), [field]: value } };
}

export function markNumbers(entry: MarkEntry) {
  return { ca: entry.ca.trim() === "" ? null : Number(entry.ca), exam: entry.exam.trim() === "" ? null : Number(entry.exam) };
}