// Bulk decisions. The only bulk code that talks to the server.
import { BULK_OUTCOME, type BulkDecisionBody, type BulkDecisionResponse, type DecisionValue } from '@ping/api-client/access-requests';
import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { currentUser } from '../../../../app/currentUser';
import { useServices } from '../../../../app/services';
import { requestKeys } from '../../shared/requestKeys';

/** A row's status while a bulk decision is in flight (confirmed: false) or just confirmed by the server. */
export interface RowStatusOverride {
  decision: DecisionValue;
  confirmed: boolean;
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
    mutationFn: (body: BulkDecisionBody) => accessRequests.bulkDecide(body, { actor: currentUser.name }),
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
    select: (m) => ({ status: m.state.status, body: m.state.variables as BulkDecisionBody | undefined, data: m.state.data as BulkDecisionResponse | undefined }),
  }).slice(-1);

  return useMemo(() => {
    if (!latest?.body) return new Map();
    const { decision } = latest.body;
    // TanStack's own mutation statuses.
    if (latest.status === 'pending') return new Map(latest.body.items.map((i) => [i.requestId, { decision, confirmed: false }]));
    if (latest.status === 'success' && latest.data)
      return new Map(latest.data.results.filter((r) => r.outcome === BULK_OUTCOME.SUCCESS).map((r) => [r.requestId, { decision, confirmed: true }]));
    return new Map();
  }, [latest?.status, latest?.body, latest?.data]);
}
