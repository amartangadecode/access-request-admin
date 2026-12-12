// Deciding one request. The only decision code that talks to the server.
import type { AccessRequest, DecisionBody } from '@ping/api-client/access-requests';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { currentUser } from '../../../../app/currentUser';
import { useServices } from '../../../../app/services';
import { requestKeys } from '../../shared/requestKeys';

/**
 * Decide one request. On success the server's record replaces the cached one
 * (nothing is shown as decided before the 200) and everything about requests
 * is refreshed: the queue page, the overview counts, the open record.
 * Errors (409, 422, network) reach the caller to handle.
 */
export function useDecideRequest() {
  const { accessRequests } = useServices();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, body }: { requestId: string; body: DecisionBody }) =>
      accessRequests.decide(requestId, body, { actor: currentUser.name }),
    onSuccess: (updated: AccessRequest) => {
      queryClient.setQueryData(requestKeys.detail(updated.requestId), updated);
      return queryClient.invalidateQueries({ queryKey: requestKeys.all });
    },
  });
}
