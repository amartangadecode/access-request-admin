// One request: loading it fresh, and deciding it. The only detail code that talks to the server.
import type { AccessRequest, DecisionBody } from '@ping/api-client/access-requests';
import { LIST_STATUS } from '@ping/core/composite/QueryTable';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useServices } from '../../../app/services';
import { requestKeys } from '../shared/requestKeys';
import type { RequestHandle } from './RequestDetailPage.types';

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

/**
 * Decide one request. On success the server's record replaces the cached one
 * (nothing is shown as decided before the 200) and everything about requests
 * is refreshed: the queue page and the open record.
 * Errors (409, 422, network) reach the caller to handle.
 */
export function useDecideRequest() {
  const { accessRequests } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, body }: { requestId: string; body: DecisionBody }) => accessRequests.decide(requestId, body),
    onSuccess: (updated: AccessRequest) => {
      queryClient.setQueryData(requestKeys.detail(updated.requestId), updated);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: requestKeys.all })
  });
}
