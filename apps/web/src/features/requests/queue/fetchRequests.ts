import type { AccessRequestsClient } from '@ara/api-client/access-requests';
import type { ListFetcher, TableQuery } from '@ara/core/hooks';
import type { AccessRequest, ListRequestsQuery } from '@ara/contracts/access-requests';

/** Table query → API params. Values were validated against the contract enums when read from the URL. */
export function toListQuery(query: TableQuery): ListRequestsQuery {
  const { status, type, riskFlag, search } = query.filters;
  return {
    status: status as ListRequestsQuery['status'],
    type: type as ListRequestsQuery['type'],
    riskFlag,
    search,
    sortBy: query.sort.columnId as ListRequestsQuery['sortBy'],
    sortDir: query.sort.direction,
    page: query.page,
    pageSize: query.pageSize,
  };
}

export const createRequestsFetcher =
  (client: AccessRequestsClient): ListFetcher<AccessRequest> =>
  async (query, signal) => {
    const page = await client.listRequests(toListQuery(query), { signal });
    return { rows: page.items, total: page.total };
  };
