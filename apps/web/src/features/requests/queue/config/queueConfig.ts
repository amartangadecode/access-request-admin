import { FILTER_KIND, type FilterField } from '@ping/core/composite/Filter';
import {
  REQUEST_STATUS,
  REQUEST_STATUSES,
  REQUEST_TYPES,
  SORT_DIRECTION,
  SORT_KEY,
  SORT_KEYS,
  type SortKey,
} from '@ping/api-client/access-requests';
import type { QueueFilters, QueueQuery } from '../QueuePage.types';
import { KNOWN_RISK_FLAGS, riskFlagLabel, statusLabel, typeLabel } from '../../shared/mappers';
import type { QueryStateConfig, QueryTableLabels } from '@ping/core/composite/QueryTable';

export const PAGE_SIZES = [10, 25, 50, 100];

/** The queue shows 10 at a time: a screenful to triage. (The API's own default is 25.) */
export const QUEUE_PAGE_SIZE = 10;

/** The "all pending" view, used as the default and by the header. */
export const PENDING_FILTERS: QueueFilters = { status: REQUEST_STATUS.PENDING };

/** Triage defaults: pending requests, most urgent first, a screenful at a time. */
export const DEFAULT_QUEUE_QUERY: QueueQuery = {
  filters: PENDING_FILTERS,
  sort: { columnId: SORT_KEY.dueDate, direction: SORT_DIRECTION.asc },
  page: 1,
  pageSize: QUEUE_PAGE_SIZE,
};

/**
 * The queue's filter fields. Field ids are also the URL and API parameter
 * names. Options come from the contract's enums, never from the rows.
 */
export const queueFilters: FilterField[] = [
  { kind: FILTER_KIND.SEARCH, id: 'search', label: 'Search', hideLabel: true, placeholder: 'Search requester, resource or ID' },
  {
    kind: FILTER_KIND.SELECT,
    id: 'status',
    label: 'Status',
    options: [{ value: '', label: 'All statuses' }, ...REQUEST_STATUSES.map((s) => ({ value: s, label: statusLabel(s) }))],
  },
  {
    kind: FILTER_KIND.SELECT,
    id: 'type',
    label: 'Type',
    options: [{ value: '', label: 'All types' }, ...REQUEST_TYPES.map((t) => ({ value: t, label: typeLabel(t) }))],
  },
  {
    kind: FILTER_KIND.SELECT,
    id: 'riskFlag',
    label: 'Risk',
    options: [{ value: '', label: 'Any risk' }, ...KNOWN_RISK_FLAGS.map((f) => ({ value: f, label: riskFlagLabel(f) }))],
  },
];

/** How the queue's query lives in the URL: keys and allowed values come from the filter fields. */
export const QUEUE_QUERY_CONFIG: QueryStateConfig<QueueFilters, SortKey> = {
  fields: queueFilters,
  defaults: DEFAULT_QUEUE_QUERY,
  sortKeys: SORT_KEYS,
  pageSizes: PAGE_SIZES,
};

/** Every piece of copy the queue table shows. */
export const queueLabels: QueryTableLabels = {
  filter: 'Filter requests',
  resetFilters: 'Clear filters',
  loading: 'Loading requests',
  results: (total) => `${total} ${total === 1 ? 'request' : 'requests'}`,
  emptyTitle: 'No requests match these filters',
  emptyDescription: 'Try another search, or clear the filters to see every request.',
  errorTitle: 'Requests could not be loaded',
  errorDescription: 'The access request service is not responding. Check your connection, then retry.',
  retry: 'Retry',
  pagination: {
    nav: 'Pagination',
    first: 'First page',
    previous: 'Previous page',
    next: 'Next page',
    last: 'Last page',
    pageSize: 'Rows per page',
    range: (from, to, total) => (total === 0 ? 'No requests' : `${from}–${to} of ${total}`),
  },
};
