import type { BadgeTone } from '@ara/core/Badge';
import type { Priority, RequestStatus, RequestType } from '@ara/contracts/access-requests';

/** Shown for any absent optional field, so a gap never looks like a bug. */
export const EMPTY = '—';

export const STATUS_LABEL: Record<RequestStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  DENIED: 'Denied',
  CANCELLED: 'Cancelled',
};

export const STATUS_TONE: Record<RequestStatus, BadgeTone> = {
  PENDING: 'info',
  APPROVED: 'success',
  DENIED: 'danger',
  CANCELLED: 'neutral',
};

export const TYPE_LABEL: Record<RequestType, string> = { GRANT: 'Grant', REVOKE: 'Revoke' };

export const PRIORITY_LABEL: Record<Priority, string> = { LOW: 'Low', NORMAL: 'Normal', HIGH: 'High' };
export const PRIORITY_TONE: Record<Priority, BadgeTone> = { LOW: 'neutral', NORMAL: 'neutral', HIGH: 'warning' };

const RISK_FLAG_LABEL: Record<string, string> = {
  SOD_CONFLICT: 'SoD conflict',
  PRIVILEGED_ACCESS: 'Privileged',
  DORMANT_90D: 'Dormant 90d',
  NEW_REQUESTER: 'New requester',
};

const RISK_FLAG_DESCRIPTION: Record<string, string> = {
  SOD_CONFLICT: 'Combines with access the requester already has in a way a segregation-of-duties policy forbids.',
  PRIVILEGED_ACCESS: 'Grants administrative or otherwise elevated rights.',
  DORMANT_90D: 'The account has been inactive for at least 90 days.',
  NEW_REQUESTER: 'The requester joined recently and has little access history.',
};

/** "SOME_NEW_FLAG" → "Some new flag": unknown values are shown, never dropped. */
export const humanize = (code: string): string =>
  code
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .join(' ')
    .replace(/^./, (c) => c.toUpperCase());

export const riskFlagLabel = (flag: string): string => RISK_FLAG_LABEL[flag] ?? humanize(flag);
export const riskFlagDescription = (flag: string): string | undefined => RISK_FLAG_DESCRIPTION[flag];
export const riskFlagTone = (flag: string): BadgeTone => (flag === 'SOD_CONFLICT' ? 'danger' : flag in RISK_FLAG_LABEL ? 'warning' : 'neutral');

export const statusLabel = (status: string): string => STATUS_LABEL[status as RequestStatus] ?? humanize(status);
export const statusTone = (status: string): BadgeTone => STATUS_TONE[status as RequestStatus] ?? 'neutral';
export const priorityLabel = (priority: string): string => PRIORITY_LABEL[priority as Priority] ?? humanize(priority);
export const priorityTone = (priority: string): BadgeTone => PRIORITY_TONE[priority as Priority] ?? 'neutral';
export const typeLabel = (type: string): string => TYPE_LABEL[type as RequestType] ?? humanize(type);

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** A calendar date (YYYY-MM-DD), formatted without shifting across time zones. */
export function formatDate(value: string | undefined): string {
  if (!value) return EMPTY;
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return value;
  return dateFormat.format(new Date(y, m - 1, d));
}

/** A timestamp in the viewer's time zone. */
export function formatDateTime(value: string | undefined): string {
  if (!value) return EMPTY;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : dateTimeFormat.format(date);
}

/** Trims and falls back to EMPTY, also for the dataset's literal "—" placeholders. */
export const orEmpty = (value: string | undefined | null): string => value?.trim() || EMPTY;
