/** Calendar-date helpers. Pure functions; no domain knowledge. */

export const URGENCY = { OVERDUE: 'overdue', DUE_SOON: 'dueSoon' } as const;
export type DueUrgency = (typeof URGENCY)[keyof typeof URGENCY];

const DAY_MS = 86_400_000;
const dayNumber = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / DAY_MS;

/**
 * Whole calendar days from `now` (in the viewer's time zone) to a YYYY-MM-DD
 * date: 0 = today, negative = past. Undefined for a malformed date.
 */
export function daysUntil(date: string, now: Date): number | undefined {
  const [y, m, d] = date.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  return dayNumber(y, m, d) - dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

/**
 * Urgency of a due date: before today = overdue; today through `soonDays`
 * ahead = due soon; otherwise (or no/malformed date) none.
 */
export function dueUrgency(dueDate: string | undefined, now: Date, soonDays = 2): DueUrgency | undefined {
  const days = dueDate ? daysUntil(dueDate, now) : undefined;
  if (days === undefined) return undefined;
  if (days < 0) return URGENCY.OVERDUE;
  if (days <= soonDays) return URGENCY.DUE_SOON;
  return undefined;
}
