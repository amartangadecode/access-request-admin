import type { DecisionValue, RequestStatus, RequestType, RiskFlag, SortKey } from '@ping/api-client/access-requests';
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

/** A row's status while a bulk decision is in flight (confirmed: false) or just confirmed by the server. */
export interface RowStatusOverride {
  decision: DecisionValue;
  confirmed: boolean;
}
