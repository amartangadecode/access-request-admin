// The queue's server calls: the current page, and bulk decisions. The only queue code that talks to the server.
import type { AccessRequest, BulkDecisionBody } from '@ping/api-client/access-requests';
import { LIST_STATUS, type ListState } from '@ping/core/composite/QueryTable';
import { keepPreviousData, useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useServices } from '../../../app/services';
import { requestKeys } from '../shared/requestKeys';
import { toRequest, queryKey } from './utils';
import type { QueueQuery } from './QueuePage.types';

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

/**
 * Apply one decision to many requests. Partial success is normal, so the
 * per-item results are returned to the caller; whatever happened, request
 * data is refreshed afterwards.
 */
export function useBulkDecide() {
  const { accessRequests } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: BulkDecisionBody) => accessRequests.bulkDecide(body),
    onSettled: () => queryClient.invalidateQueries({ queryKey: requestKeys.all }),
  });
}
