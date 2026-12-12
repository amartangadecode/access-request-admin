import { requiresJustification } from '@ping/access-requests-policy';
import {
  BULK_OUTCOME,
  DECISION,
  type AccessRequest,
  type BulkFailureReason,
  type BulkResult,
  type DecisionValue,
} from '@ping/api-client/access-requests';

/* The bulk decision's rules and wording, as pure functions. */

/**
 * The same rule as single decisions, across the batch: DENY always needs a
 * justification; APPROVE needs one if any selected request is risk-flagged
 * (one justification is sent for the whole batch).
 */
export function bulkJustificationError(
  decision: DecisionValue,
  requests: Pick<AccessRequest, 'riskFlags'>[],
  justification: string,
): string | undefined {
  if (justification.trim()) return undefined;
  if (decision === DECISION.DENY) return 'A justification is required to deny requests.';
  const flagged = requests.filter((r) => requiresJustification(DECISION.APPROVE, r)).length;
  if (flagged === 0) return undefined;
  return `A justification is required: ${flagged} of the selected requests ${flagged === 1 ? 'is' : 'are'} risk-flagged.`;
}

export const bulkNeedsJustification = (decision: DecisionValue, requests: Pick<AccessRequest, 'riskFlags'>[]): boolean =>
  requests.some((r) => requiresJustification(decision, r));

/** Why an item failed, in words a reviewer can act on. */
export const FAILURE_REASON: Record<BulkFailureReason, string> = {
  ALREADY_DECIDED: 'Already decided, probably by another administrator',
  STALE_VERSION: 'Changed since you loaded it; review it and try again',
  JUSTIFICATION_REQUIRED: 'Needs a justification',
  NOT_FOUND: 'No longer exists',
};

export const failureReason = (reason: string): string => FAILURE_REASON[reason as BulkFailureReason] ?? 'Could not be decided';

/** "3 of 5 approved", or "All 5 denied". */
export function summarize(results: BulkResult[], decision: DecisionValue): string {
  const verb = decision === DECISION.APPROVE ? 'approved' : 'denied';
  const succeeded = results.filter((r) => r.outcome === BULK_OUTCOME.SUCCESS).length;
  if (succeeded === results.length) return `All ${results.length} ${verb}.`;
  return `${succeeded} of ${results.length} ${verb}.`;
}
