/** Pure fee-ledger helpers shared by staff and student views. Amounts are exact numbers, never display strings. */
export type Period = { id?: string; period_start: string; period_end: string; amount_due: number | string; amount_paid: number | string };

export function summarize(periods: Period[], today = new Date()) {
  const sorted = [...periods].sort((a, b) => a.period_start.localeCompare(b.period_start));
  const cents = (v: number | string) => Math.round(Number(v) * 100);
  const due = sorted.reduce((t, p) => t + cents(p.amount_due), 0);
  const paid = sorted.reduce((t, p) => t + cents(p.amount_paid), 0);
  const outstanding = due - paid;
  const oldestUnpaid = sorted.find((p) => cents(p.amount_paid) < cents(p.amount_due));
  const last = sorted[sorted.length - 1];
  const nextDue = oldestUnpaid ? oldestUnpaid.period_start : last ? last.period_end : null;
  const remainingDays = nextDue ? Math.ceil((new Date(nextDue).getTime() - today.getTime()) / 86400000) : null;
  return {
    totalDue: due / 100, totalPaid: paid / 100, outstanding: outstanding / 100,
    nextDue, remainingDays, overdue: !!oldestUnpaid && new Date(oldestUnpaid.period_start) < today,
    unpaidPeriods: sorted.filter((p) => cents(p.amount_paid) < cents(p.amount_due)).length,
  };
}

/** Allocate a payment to the oldest outstanding periods first (mirrors public.verify_payment). */
export function allocateOldestFirst(periods: Period[], amount: number) {
  let remaining = Math.round(amount * 100);
  const out: { period_start: string; amount: number }[] = [];
  for (const p of [...periods].sort((a, b) => a.period_start.localeCompare(b.period_start))) {
    if (remaining <= 0) break;
    const gap = Math.round(Number(p.amount_due) * 100) - Math.round(Number(p.amount_paid) * 100);
    if (gap <= 0) continue;
    const take = Math.min(gap, remaining);
    out.push({ period_start: p.period_start, amount: take / 100 });
    remaining -= take;
  }
  return { allocations: out, unallocated: remaining / 100 };
}
