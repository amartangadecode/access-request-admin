import type { FilterField } from '@ara/core/Filter';
import type { TableQueryConfig } from '@ara/core/hooks';
import {
  KNOWN_RISK_FLAGS,
  REQUEST_STATUSES,
  REQUEST_TYPES,
  SORT_KEYS,
} from '@ara/contracts/access-requests';
import { riskFlagLabel, statusLabel, typeLabel } from '../labels';

export const PAGE_SIZES = [10, 25, 50, 100];

/** The queue shows 10 at a time: a screenful to triage. (The API's own default is 25.) */
export const QUEUE_PAGE_SIZE = 10;

/**
 * The single definition of the queue's filters. Field ids are API query
 * param names, so the URL state, the API call and the controls all derive
 * from this list. Options come from the contract's enums, never from rows.
 */
export const queueFilters: FilterField[] = [
  { kind: 'search', id: 'search', label: 'Search', hideLabel: true, placeholder: 'Search requester, resource or ID' },
  {
    kind: 'select',
    id: 'status',
    label: 'Status',
    options: [{ value: '', label: 'All statuses' }, ...REQUEST_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))],
  },
  {
    kind: 'select',
    id: 'type',
    label: 'Type',
    options: [{ value: '', label: 'All types' }, ...REQUEST_TYPES.map((t) => ({ value: t, label: typeLabel(t) }))],
  },
  {
    kind: 'select',
    id: 'riskFlag',
    label: 'Risk',
    options: [{ value: '', label: 'Any risk' }, ...KNOWN_RISK_FLAGS.map((f) => ({ value: f, label: riskFlagLabel(f) }))],
  },
];

/**
 * Triage defaults: pending requests, most urgent first. (The API's own
 * default is newest first; the queue asks for what a reviewer needs.)
 */
export const queueQueryConfig: Omit<TableQueryConfig, 'prefix'> = {
  defaults: {
    filters: { status: 'PENDING' },
    sort: { columnId: 'dueDate', direction: 'asc' },
    page: 1,
    pageSize: QUEUE_PAGE_SIZE,
  },
  filterKeys: queueFilters.map((f) => f.id),
  filterValues: { status: REQUEST_STATUSES, type: REQUEST_TYPES, riskFlag: KNOWN_RISK_FLAGS },
  sortKeys: SORT_KEYS,
  pageSizeOptions: PAGE_SIZES,
};
