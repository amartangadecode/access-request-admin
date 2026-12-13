/*
 * Domain → display: how contract values (statuses, priorities, types, risk
 * flags, history events) are worded and colored. Generic formatting (dates,
 * empty values, humanizing codes) comes from @ping/core/format.
 */
import { URGENCY, dueUrgency, type DueUrgency } from '@ping/core/date';
import { humanize } from '@ping/core/format';
import type { BadgeTone } from '@ping/core/primitives/Badge';
import { isDecidable } from './rules';
import {
  PRIORITY,
  REQUEST_STATUS,
  REQUEST_TYPE,
  type Priority,
  type RequestStatus,
  type AccessRequest,
  type RequestType,
  DECISION,
  type DecisionValue,
} from '@ping/api-client/access-requests';

const STATUS_LABEL: Record<RequestStatus, string> = {
  [REQUEST_STATUS.PENDING]: 'Pending',
  [REQUEST_STATUS.APPROVED]: 'Approved',
  [REQUEST_STATUS.DENIED]: 'Denied',
  [REQUEST_STATUS.CANCELLED]: 'Cancelled',
};

const STATUS_TONE: Record<RequestStatus, BadgeTone> = {
  [REQUEST_STATUS.PENDING]: 'info',
  [REQUEST_STATUS.APPROVED]: 'success',
  [REQUEST_STATUS.DENIED]: 'danger',
  [REQUEST_STATUS.CANCELLED]: 'neutral',
};

/** Button and title wording for each decision. */
export const DECISION_VERB: Record<DecisionValue, string> = { [DECISION.APPROVE]: 'Approve', [DECISION.DENY]: 'Deny' };

const TYPE_LABEL: Record<RequestType, string> = { [REQUEST_TYPE.GRANT]: 'Grant', [REQUEST_TYPE.REVOKE]: 'Revoke' };

const PRIORITY_LABEL: Record<Priority, string> = { [PRIORITY.LOW]: 'Low', [PRIORITY.NORMAL]: 'Normal', [PRIORITY.HIGH]: 'High' };
const PRIORITY_TONE: Record<Priority, BadgeTone> = {
  [PRIORITY.LOW]: 'neutral',
  [PRIORITY.NORMAL]: 'neutral',
  [PRIORITY.HIGH]: 'warning',
};

/*
 * Risk flags and history events are open sets in the contract (`type: string`;
 * "clients must render unknown flags rather than drop them"), so nothing is
 * generated for them: the UI names the ones it has wording for, and shows any
 * other value humanized.
 */
const RISK_FLAG_LABEL = {
  SOD_CONFLICT: 'SoD conflict',
  PRIVILEGED_ACCESS: 'Privileged',
  DORMANT_90D: 'Dormant 90d',
  NEW_REQUESTER: 'New requester',
} as const satisfies Record<string, string>;

const RISK_FLAG_DESCRIPTION: Record<string, string> = {
  SOD_CONFLICT: 'Combines with access the requester already has in a way a segregation-of-duties policy forbids.',
  PRIVILEGED_ACCESS: 'Grants administrative or otherwise elevated rights.',
  DORMANT_90D: 'The account has been inactive for at least 90 days.',
  NEW_REQUESTER: 'The requester joined recently and has little access history.',
};

/**
 * Flags the product has copy for, used for the risk filter and the quick views. The
 * data may carry others; those are still shown (humanized), never dropped.
 */
export const KNOWN_RISK_FLAGS = Object.keys(RISK_FLAG_LABEL) as (keyof typeof RISK_FLAG_LABEL)[];

/** Named access to the known flags, e.g. `RISK_FLAG.SOD_CONFLICT`. */
export const RISK_FLAG = Object.freeze(Object.fromEntries(KNOWN_RISK_FLAGS.map((f) => [f, f]))) as {
  readonly [K in keyof typeof RISK_FLAG_LABEL]: K;
};

/** How history events read after the actor's name (an open set in the contract; see above). */
const HISTORY_EVENT_LABEL: Record<string, string> = {
  REQUESTED: 'requested access',
  DECIDED: 'decided',
  CANCELLED: 'cancelled the request',
};

export const riskFlagLabel = (flag: string): string => (RISK_FLAG_LABEL as Record<string, string>)[flag] ?? humanize(flag);
export const riskFlagDescription = (flag: string): string | undefined => RISK_FLAG_DESCRIPTION[flag];
export const riskFlagTone = (flag: string): BadgeTone =>
  flag === RISK_FLAG.SOD_CONFLICT ? 'danger' : flag in RISK_FLAG_LABEL ? 'warning' : 'neutral';

export const statusLabel = (status: string): string => STATUS_LABEL[status as RequestStatus] ?? humanize(status);
export const statusTone = (status: string): BadgeTone => STATUS_TONE[status as RequestStatus] ?? 'neutral';
export const priorityLabel = (priority: string): string => PRIORITY_LABEL[priority as Priority] ?? humanize(priority);
export const priorityTone = (priority: string): BadgeTone => PRIORITY_TONE[priority as Priority] ?? 'neutral';
export const typeLabel = (type: string): string => TYPE_LABEL[type as RequestType] ?? humanize(type);

/**
 * "requested access", "approved", "cancelled the request"; unknown events humanized.
 * A decision reads as its outcome when the request records one.
 */
export const historyEventLabel = (event: string, outcome?: string): string =>
  event === 'DECIDED' && outcome ? statusLabel(outcome).toLowerCase() : (HISTORY_EVENT_LABEL[event] ?? humanize(event).toLowerCase());

/** Days ahead (inclusive) that count as "due soon". */
const DUE_SOON_DAYS = 2;

/** A request's due-date urgency. Only pending requests can be overdue; decided or cancelled ones have none. */
export const requestUrgency = (request: Pick<AccessRequest, 'dueDate' | 'status'>): DueUrgency | undefined =>
  isDecidable(request) ? dueUrgency(request.dueDate, new Date(), DUE_SOON_DAYS) : undefined;

export const URGENCY_LABEL: Record<DueUrgency, string> = { [URGENCY.OVERDUE]: 'Overdue', [URGENCY.DUE_SOON]: 'Due soon' };
export const URGENCY_TONE: Record<DueUrgency, BadgeTone> = { [URGENCY.OVERDUE]: 'danger', [URGENCY.DUE_SOON]: 'warning' };
