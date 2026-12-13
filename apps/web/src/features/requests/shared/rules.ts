/*
 * The decision rules the UI mirrors inline, so a reviewer is blocked before
 * the API is called. The only place in the app that knows them: today they
 * come from the rules the mock API also uses, so the inline check and the
 * server's 422 agree. With a policy engine outside the service, the API would
 * return per-request requirements instead, and only this file would change.
 * The server stays the source of truth either way: 422 and 409 are still handled.
 */
export {
  decisionOutcome,
  isDecidable,
  normalizeJustification,
  requiresJustification as isJustificationRequired,
  validateDecision,
} from '@ping/access-requests-policy';
