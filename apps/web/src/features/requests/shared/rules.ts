import { type AccessRequest, DECISION, type DecisionOutcome, type DecisionValue, REQUEST_STATUS } from '@ping/api-client/access-requests';

/*
 * The decision rules the UI mirrors inline, so a reviewer is blocked before
 * the API is called. The only place in the app that knows them. The server
 * stays the source of truth: its 422 and 409 are still handled. In production
 * the rules would come from outside the UI (a policy engine behind the
 * service, with the API returning per-request requirements), and only this
 * file would change.
 */

type Decidable = Pick<AccessRequest, 'status'>;
type Flagged = Pick<AccessRequest, 'riskFlags'>;

/** Only pending requests can be decided. */
export const isDecidable = (request: Decidable): boolean => request.status === REQUEST_STATUS.PENDING;

/** The status a decision moves a request to. */
export const decisionOutcome = (decision: DecisionValue): DecisionOutcome =>
  decision === DECISION.APPROVE ? REQUEST_STATUS.APPROVED : REQUEST_STATUS.DENIED;

/** Whitespace-only counts as no justification. */
export const normalizeJustification = (justification: string | null | undefined): string | undefined => justification?.trim() || undefined;

/** DENY always needs a justification; APPROVE only on risk-flagged requests. */
export const isJustificationRequired = (decision: DecisionValue, request: Flagged): boolean =>
  decision === DECISION.DENY || (request.riskFlags?.length ?? 0) > 0;

export type DecisionValidation = { ok: true } | { ok: false; message: string };

/** The same check the server makes, before any request. */
export function validateDecision(input: { decision: DecisionValue; justification?: string | null }, request: Flagged): DecisionValidation {
  if (!isJustificationRequired(input.decision, request) || normalizeJustification(input.justification)) return { ok: true };
  return {
    ok: false,
    message:
      input.decision === DECISION.DENY
        ? 'A justification is required to deny a request.'
        : 'A justification is required to approve a risk-flagged request.',
  };
}
