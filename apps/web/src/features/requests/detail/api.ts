// One request, fetched fresh. The only detail code that talks to the server.
import type { AccessRequest } from '@ping/api-client/access-requests';
import { LIST_STATUS, type ListStatus } from '@ping/core/composite/QueryTable';
import { useQuery } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useServices } from '../../../app/services';
import { requestKeys } from '../shared/requestKeys';

export interface RequestHandle {
  data: AccessRequest | undefined;
  status: ListStatus;
  error: unknown;
  /** Fetches the latest record and resolves with it (undefined if that failed); used for conflict recovery. */
  refetch: () => Promise<AccessRequest | undefined>;
}

/**
 * One request by id, always fetched fresh (never trusted from the list page),
 * because a decision must be sent with the current version.
 */
export function useRequest(requestId: string): RequestHandle {
  const { accessRequests: client } = useServices();
  const key = requestKeys.detail(requestId);
  const result = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => client.getRequest(requestId, { signal }),
  });

  const refetch = useCallback(async () => (await result.refetch()).data, [result]);

  return {
    data: result.data,
    status: result.isPending ? LIST_STATUS.LOADING : result.isError ? LIST_STATUS.ERROR : LIST_STATUS.SUCCESS,
    error: result.error,
    refetch,
  };
}
