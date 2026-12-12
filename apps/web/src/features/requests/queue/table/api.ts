// Queue data: the current page of requests. The only queue code that talks to the server.
import type { AccessRequest } from '@ping/api-client/access-requests';
import { LIST_STATUS, type ListState } from '@ping/core/composite/QueryTable';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { useServices } from '../../../../app/services';
import { requestKeys } from '../../shared/requestKeys';
import { toRequest } from './utils';
import type { QueueQuery } from './queue.types';

/**
 * The current queue page, mapped onto the ListState shape QueryTable uses.
 * The previous page stays on screen while the next one loads; a superseded
 * request is cancelled through the signal.
 */
export function useRequestsList(query: QueueQuery): ListState<AccessRequest> {
  const { accessRequests: client } = useServices();
  const result = useQuery({
    queryKey: requestKeys.list(query),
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
