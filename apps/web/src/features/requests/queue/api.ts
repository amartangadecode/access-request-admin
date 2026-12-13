// The queue's server calls: the current page, and bulk decisions. The only queue code that talks to the server.
import { type AccessRequest, BULK_OUTCOME, type BulkDecisionBody, type BulkDecisionResponse } from '@ping/api-client/access-requests';
import { LIST_STATUS, type ListState } from '@ping/core/composite/QueryTable';
import { keepPreviousData, useQuery, useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useServices } from '../../../app/services';
import { requestKeys } from '../shared/requestKeys';
import { toRequest, queryKey } from './utils';
import type { QueueQuery, RowStatusOverride } from './QueuePage.types';

/**
 * The current queue page, mapped onto the ListState shape QueryTable uses.
 * The previous page stays on screen while the next one loads; a superseded
 * request is cancelled through the signal.
 */
export function useRequestsList(query: QueueQuery): ListState<AccessRequest> {
  const { accessRequests: client } = useServices();
  const result = useQuery({
    queryKey: requestKeys.list(queryKey(query)),
    queryFn: async ({ signal }) => {
      const page = await client.listRequests(toRequest(query), { signal });
      return { rows: page.items, total: page.total };
    },
    placeholderData: keepPreviousData,
  });

  const { data, error, isError, isFetching, refetch } = result;
  return useMemo(
    () => ({
      data,
      error,
      status: isError ? LIST_STATUS.ERROR : isFetching ? LIST_STATUS.LOADING : LIST_STATUS.SUCCESS,
      refetch: () => void refetch(),
    }),
    [data, error, isError, isFetching, refetch],
  );
}

const BULK_DECIDE_KEY = ['bulkDecide'] as const;

/**
 * Apply one decision to many requests. Partial success is normal, so the
 * per-item results are returned to the caller; whatever happened, request
 * data is refreshed afterwards.
 */
export function useBulkDecide() {
  const { accessRequests } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: BULK_DECIDE_KEY,
    mutationFn: (body: BulkDecisionBody) => accessRequests.bulkDecide(body),
    onSettled: () => queryClient.invalidateQueries({ queryKey: requestKeys.all }),
  });
}

/**
 * Row statuses implied by the latest bulk decision, read from the mutation
 * itself rather than copied into component state: while it runs, every item
 * is "Approving…/Denying…"; once answered, successes show their outcome until
 * fresh rows arrive; if it failed, nothing is overridden.
 */
export function useBulkRowStatus(): ReadonlyMap<string, RowStatusOverride> {
  const [latest] = useMutationState({
    filters: { mutationKey: BULK_DECIDE_KEY },
    select: (m) => ({
      status: m.state.status,
      body: m.state.variables as BulkDecisionBody | undefined,
      data: m.state.data as BulkDecisionResponse | undefined,
    }),
  }).slice(-1);

  return useMemo(() => {
    if (!latest?.body) return new Map();
    const { decision } = latest.body;
    // TanStack's own mutation statuses.
    if (latest.status === 'pending') return new Map(latest.body.items.map((i) => [i.requestId, { decision, confirmed: false }]));
    if (latest.status === 'success' && latest.data)
      return new Map(
        latest.data.results.filter((r) => r.outcome === BULK_OUTCOME.SUCCESS).map((r) => [r.requestId, { decision, confirmed: true }]),
      );
    return new Map();
  }, [latest?.status, latest?.body, latest?.data]);
}
