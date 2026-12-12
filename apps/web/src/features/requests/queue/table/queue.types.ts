import type { RequestStatus, RequestType, RiskFlag, SortKey } from '@ping/api-client/access-requests';
import type { QueryTableState } from '@ping/core/composite/QueryTable';

/**
 * The queue's filters, typed with the contract's values, so a misspelled
 * status or type is a compile error rather than a filter that matches nothing.
 */
export type QueueFilters = {
  search?: string;
  status?: RequestStatus;
  type?: RequestType;
  riskFlag?: RiskFlag;
};

/** What the queue is showing: core's query-table state with the queue's filters and the API's sort keys. */
export type QueueQuery = QueryTableState<QueueFilters, SortKey>;
