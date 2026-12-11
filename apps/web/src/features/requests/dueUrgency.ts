import type { AccessRequest } from '@ara/contracts/access-requests';

export type DueUrgency = 'overdue' | 'dueSoon';

/** Days ahead (inclusive) that count as "due soon". */
export const DUE_SOON_DAYS = 2;

const DAY_MS = 86_400_000;

/** Calendar day number for a YYYY-MM-DD string, or for `now` in local time. */
const dayNumber = (y: number, m: number, d: number) => Date.UTC(y, m - 1, d) / DAY_MS;

/**
 * Urgency of a pending request against "now", by calendar day in the viewer's
 * time zone: due before today = overdue; due today through DUE_SOON_DAYS
 * ahead = due soon. Decided/cancelled requests and missing dates have none.
 */
export function dueUrgency(request: Pick<AccessRequest, 'dueDate' | 'status'>, now: Date): DueUrgency | undefined {
  if (request.status !== 'PENDING' || !request.dueDate) return undefined;
  const [y, m, d] = request.dueDate.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  const days = dayNumber(y, m, d) - dayNumber(now.getFullYear(), now.getMonth() + 1, now.getDate());
  if (days < 0) return 'overdue';
  if (days <= DUE_SOON_DAYS) return 'dueSoon';
  return undefined;
}

export const URGENCY_LABEL: Record<DueUrgency, string> = { overdue: 'Overdue', dueSoon: 'Due soon' };
