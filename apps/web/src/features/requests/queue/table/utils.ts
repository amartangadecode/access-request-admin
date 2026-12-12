import { SORT_KEYS, type ListRequestsQuery } from '@ping/api-client/access-requests';
import { QUERY_CHANGE, sanitizeFilterValues, type QueryTableChange } from '@ping/core/composite/QueryTable';
import { oneOf } from '@ping/core/url';
import type { QueueFilters, QueueQuery } from './queue.types';
import { queueFilters } from './config/queueConfig';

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
