/*
 * Decision rules shared by the server (422s) and the UI (inline validation),
 * so the two cannot drift. A stand-in for a policy decision point: in
 * production the server would evaluate policy and return per-request
 * requirements instead of the client importing the rule.
 *
 * No dependencies: the rules need only these shapes, which the generated
 * request types satisfy structurally.
 */

export type DecisionValue = 'APPROVE' | 'DENY';
export type DecisionOutcome = 'APPROVED' | 'DENIED';

interface HasRiskFlags {
  riskFlags?: readonly string[];
}

interface HasStatus {
  status: string;
}

export const isRiskFlagged = (request: HasRiskFlags): boolean => (request.riskFlags?.length ?? 0) > 0;

/** The status a decision moves a request to. */
export const decisionOutcome = (decision: DecisionValue): DecisionOutcome => (decision === 'APPROVE' ? 'APPROVED' : 'DENIED');

/** Only pending requests can be decided. */
export const isDecidable = (request: HasStatus): boolean => request.status === 'PENDING';

/** Whitespace-only counts as no justification. */
export const normalizeJustification = (justification: string | null | undefined): string | undefined => justification?.trim() || undefined;

/** DENY always needs a justification; APPROVE only on risk-flagged requests. */
export const requiresJustification = (decision: DecisionValue, request: HasRiskFlags): boolean =>
  decision === 'DENY' || isRiskFlagged(request);

export type DecisionValidation = { ok: true } | { ok: false; error: 'JUSTIFICATION_REQUIRED'; message: string };

export function validateDecision(
  input: { decision: DecisionValue; justification?: string | null },
  request: HasRiskFlags,
): DecisionValidation {
  if (!requiresJustification(input.decision, request) || normalizeJustification(input.justification)) {
    return { ok: true };
  }
  return {
    ok: false,
    error: 'JUSTIFICATION_REQUIRED',
    message:
      input.decision === 'DENY'
        ? 'A justification is required to deny a request.'
        : 'A justification is required to approve a risk-flagged request.',
  };
}
