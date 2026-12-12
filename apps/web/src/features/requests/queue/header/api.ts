// Queue counts for the header. The only header code that talks to the server.
import { REQUEST_STATUS, type RiskFlag } from '@ping/api-client/access-requests';
import { useQuery } from '@tanstack/react-query';
import { useServices } from '../../../../app/services';
import { KNOWN_RISK_FLAGS } from '../../shared/mappers';
import { requestKeys } from '../../shared/requestKeys';

export interface QueueCounts {
  pending?: number;
  /** Pending requests carrying each known risk flag. */
  byFlag: Partial<Record<RiskFlag, number>>;
}

/**
 * Queue counts for the overview chips, using only filters the API contract
 * has: one `pageSize=1` call per count, reading `total`. Overdue/due-soon
 * counts would need a server-side due-date filter or a stats endpoint, so
 * they are deliberately not computed by fetching everything.
 *
 * Refreshes whenever request data is invalidated (e.g. after a decision).
 * On failure the chips keep working as filters, without numbers.
 */
export function useQueueCounts(): QueueCounts {
  const { accessRequests: client } = useServices();
  const { data } = useQuery({
    queryKey: requestKeys.overview(),
    queryFn: async ({ signal }) => {
      const count = (riskFlag?: RiskFlag) => client.listRequests({ status: REQUEST_STATUS.PENDING, riskFlag, pageSize: 1 }, { signal }).then((page) => page.total);
      const [pending, ...flagCounts] = await Promise.all([count(), ...KNOWN_RISK_FLAGS.map((flag) => count(flag))]);
      return { pending, byFlag: Object.fromEntries(KNOWN_RISK_FLAGS.map((flag, i) => [flag, flagCounts[i]])) } as QueueCounts;
    },
  });
  return data ?? { byFlag: {} };
}
