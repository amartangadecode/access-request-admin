import { type AccessRequest, DECISION, type DecisionOutcome, type DecisionValue, ERROR_CODE, REQUEST_STATUS } from './contract/types';

/* The decision rules the service enforces (the UI mirrors them inline). */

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

export type DecisionValidation = { ok: true } | { ok: false; error: typeof ERROR_CODE.JUSTIFICATION_REQUIRED; message: string };

export function validateDecision(input: { decision: DecisionValue; justification?: string | null }, request: Flagged): DecisionValidation {
  if (!isJustificationRequired(input.decision, request) || normalizeJustification(input.justification)) return { ok: true };
  return {
    ok: false,
    error: ERROR_CODE.JUSTIFICATION_REQUIRED,
    message:
      input.decision === DECISION.DENY
        ? 'A justification is required to deny a request.'
        : 'A justification is required to approve a risk-flagged request.',
  };
}
