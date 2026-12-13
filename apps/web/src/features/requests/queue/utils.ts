import {
  SORT_KEYS,
  type ListRequestsQuery,
  BULK_OUTCOME,
  DECISION,
  type AccessRequest,
  type BulkFailureReason,
  type BulkResult,
  type DecisionValue,
} from '@ping/api-client/access-requests';
import { QUERY_CHANGE, sanitizeFilterValues, type QueryTableChange } from '@ping/core/composite/QueryTable';
import { oneOf } from '@ping/core/url';
import type { QueueFilters, QueueQuery } from './QueuePage.types';
import { queueFilters } from './config/queueConfig';
import { requiresJustification } from '@ping/access-requests-policy';

/*
 * Everything that processes the queue's query, as pure functions:
 * applying user changes, and turning it into the API request. (Reading and
 * writing it in the URL is generic: core's readQueryState / toQueryParams.)
 */

/**
 * The next query after a user change. Anything that changes which requests
 * match, or how many fit on a page, starts again at page 1; paging keeps the rest.
 */
export function applyChange(query: QueueQuery, change: QueryTableChange): QueueQuery {
  switch (change.type) {
    case QUERY_CHANGE.FILTERS:
      return { ...query, filters: sanitizeFilterValues<QueueFilters>(change.filters, queueFilters), page: 1 };
    case QUERY_CHANGE.SORT:
      return {
        ...query,
        sort: { columnId: oneOf(change.sort.columnId, SORT_KEYS) ?? query.sort.columnId, direction: change.sort.direction },
        page: 1,
      };
    case QUERY_CHANGE.PAGE_SIZE:
      return { ...query, pageSize: change.pageSize, page: 1 };
    case QUERY_CHANGE.PAGE:
      return { ...query, page: change.page };
  }
}

/** The query as GET /requests parameters. Filters are already typed with the contract's values. */
export function toRequest(query: QueueQuery): ListRequestsQuery {
  const { status, type, riskFlag, search } = query.filters;
  return {
    status,
    type,
    riskFlag,
    search,
    sortBy: query.sort.columnId,
    sortDir: query.sort.direction,
    page: query.page,
    pageSize: query.pageSize,
  };
}

/** Stable identity of a query (for cache keys and "did the view change?"), whatever the filter order. */
export function queryKey(query: QueueQuery): string {
  const filters = Object.entries(query.filters).sort(([a], [b]) => a.localeCompare(b));
  return JSON.stringify([filters, query.sort.columnId, query.sort.direction, query.page, query.pageSize]);
}

/* The bulk decision's rules and wording, as pure functions. */

/**
 * The same rule as single decisions, across the batch: DENY always needs a
 * justification; APPROVE needs one if any selected request is risk-flagged
 * (one justification is sent for the whole batch).
 */
export function bulkJustificationError(
  decision: DecisionValue,
  requests: Pick<AccessRequest, 'riskFlags'>[],
  justification: string,
): string | undefined {
  if (justification.trim()) return undefined;
  if (decision === DECISION.DENY) return 'A justification is required to deny requests.';
  const flagged = requests.filter((r) => requiresJustification(DECISION.APPROVE, r)).length;
  if (flagged === 0) return undefined;
  return `A justification is required: ${flagged} of the selected requests ${flagged === 1 ? 'is' : 'are'} risk-flagged.`;
}

export const bulkNeedsJustification = (decision: DecisionValue, requests: Pick<AccessRequest, 'riskFlags'>[]): boolean =>
  requests.some((r) => requiresJustification(decision, r));

/** Why an item failed, in words a reviewer can act on. */
export const FAILURE_REASON: Record<BulkFailureReason, string> = {
  ALREADY_DECIDED: 'Already decided, probably by another administrator',
  STALE_VERSION: 'Changed since you loaded it; review it and try again',
  JUSTIFICATION_REQUIRED: 'Needs a justification',
  NOT_FOUND: 'No longer exists',
};

export const failureReason = (reason: string): string => FAILURE_REASON[reason as BulkFailureReason] ?? 'Could not be decided';

/** "3 of 5 approved", or "All 5 denied". */
export function summarize(results: BulkResult[], decision: DecisionValue): string {
  const verb = decision === DECISION.APPROVE ? 'approved' : 'denied';
  const succeeded = results.filter((r) => r.outcome === BULK_OUTCOME.SUCCESS).length;
  if (succeeded === results.length) return `All ${results.length} ${verb}.`;
  return `${succeeded} of ${results.length} ${verb}.`;
}
