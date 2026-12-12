// Friendly names over the generated types for the Access Requests service.
// Never edit schema.gen.ts by hand: change @ping/access-requests-openapi and run `npm run generate`.
export type {
  AccessRequest,
  BulkDecisionBody,
  BulkDecisionItem,
  BulkDecisionResponse,
  BulkFailureReason,
  BulkResult,
  DecisionBody,
  DecisionOutcome,
  DecisionRecord,
  DecisionValue,
  ErrorCode,
  HistoryEntry,
  Priority,
  RequestPage,
  RequestStatus,
  RequestType,
  Requester,
  Resource,
  RiskFlag,
  SodConflict,
  SortDirection,
  SortKey,
  Error as ErrorBody,
  paths,
} from './schema.gen';

export {
  bulkFailureReasonValues as BULK_FAILURE_REASONS,
  decisionValueValues as DECISIONS,
  errorCodeValues as ERROR_CODES,
  priorityValues as PRIORITIES,
  requestStatusValues as REQUEST_STATUSES,
  requestTypeValues as REQUEST_TYPES,
  sortDirectionValues as SORT_DIRECTIONS,
  sortKeyValues as SORT_KEYS,
} from './schema.gen';

import type { BulkResult, paths } from './schema.gen';
import {
  decisionValueValues,
  errorCodeValues,
  priorityValues,
  requestStatusValues,
  requestTypeValues,
  sortDirectionValues,
  sortKeyValues,
} from './schema.gen';

/** `['A', 'B']` → `{ A: 'A', B: 'B' }`, so code can write `REQUEST_STATUS.PENDING`. */
const byValue = <T extends string>(values: readonly T[]) =>
  Object.freeze(Object.fromEntries(values.map((v) => [v, v]))) as { readonly [K in T]: K };

/*
 * Named access to the contract's enum values, generated from the same arrays
 * as REQUEST_STATUSES etc. Use these instead of string literals: one source,
 * and a value removed from the spec breaks the build where it is used.
 */
export const REQUEST_STATUS = byValue(requestStatusValues);
export const REQUEST_TYPE = byValue(requestTypeValues);
export const PRIORITY = byValue(priorityValues);
export const DECISION = byValue(decisionValueValues);
export const SORT_DIRECTION = byValue(sortDirectionValues);
export const SORT_KEY = byValue(sortKeyValues);
export const ERROR_CODE = byValue(errorCodeValues);

/** Per-item bulk outcomes. The spec makes each a constant on its own schema, so no values array is generated; `satisfies` keeps these in step with it. */
export const BULK_OUTCOME = { SUCCESS: 'SUCCESS', FAILED: 'FAILED' } as const satisfies Record<string, BulkResult['outcome']>;

/** Narrows a bulk result to a failure (which carries a reason). */
export const isBulkFailure = (result: BulkResult): result is Extract<BulkResult, { outcome: typeof BULK_OUTCOME.FAILED }> =>
  result.outcome === BULK_OUTCOME.FAILED;

/** Query parameters of GET /requests. */
export type ListRequestsQuery = NonNullable<paths['/requests']['get']['parameters']['query']>;
