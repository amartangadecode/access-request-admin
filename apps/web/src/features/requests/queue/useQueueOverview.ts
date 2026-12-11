import type { AccessRequestsClient } from '@ara/api-client/access-requests';
import { KNOWN_RISK_FLAGS, type RiskFlag } from '@ara/contracts/access-requests';
import { useEffect, useState } from 'react';

export interface QueueOverview {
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
 * `refreshKey` changes when counts may have moved (e.g. after a decision).
 */
export function useQueueOverview(client: AccessRequestsClient, refreshKey: unknown): QueueOverview {
  const [overview, setOverview] = useState<QueueOverview>({ byFlag: {} });

  useEffect(() => {
    const controller = new AbortController();
    const count = (riskFlag?: RiskFlag) =>
      client.listRequests({ status: 'PENDING', riskFlag, pageSize: 1 }, { signal: controller.signal }).then((page) => page.total);

    Promise.all([count(), ...KNOWN_RISK_FLAGS.map((flag) => count(flag))]).then(
      ([pending, ...flagCounts]) => {
        setOverview({ pending, byFlag: Object.fromEntries(KNOWN_RISK_FLAGS.map((flag, i) => [flag, flagCounts[i]])) });
      },
      () => {
        // Counts are a convenience: on failure the chips keep working as filters, without numbers.
        if (!controller.signal.aborted) setOverview({ byFlag: {} });
      },
    );
    return () => controller.abort();
  }, [client, refreshKey]);

  return overview;
}
