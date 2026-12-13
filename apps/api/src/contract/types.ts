// The server's own generated view of its contract (it does not import the client).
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
import { decisionValueValues, errorCodeValues, requestStatusValues, sortDirectionValues, sortKeyValues } from './schema.gen';

/** `['A', 'B']` → `{ A: 'A', B: 'B' }`, so code can write `ERROR_CODE.NOT_FOUND`. */
const byValue = <T extends string>(values: readonly T[]) =>
  Object.freeze(Object.fromEntries(values.map((v) => [v, v]))) as { readonly [K in T]: K };

export const ERROR_CODE = byValue(errorCodeValues);
export const REQUEST_STATUS = byValue(requestStatusValues);
export const DECISION = byValue(decisionValueValues);
export const SORT_KEY = byValue(sortKeyValues);
export const SORT_DIRECTION = byValue(sortDirectionValues);

/** Per-item bulk outcomes: constants on their own schemas in the spec, so checked against it with `satisfies`. */
export const BULK_OUTCOME = { SUCCESS: 'SUCCESS', FAILED: 'FAILED' } as const satisfies Record<string, BulkResult['outcome']>;

/** Query parameters of GET /requests. */
export type ListRequestsQuery = NonNullable<paths['/requests']['get']['parameters']['query']>;

/** The same query once validated: sort and paging are always set (defaults applied). */
type Defaulted = 'sortBy' | 'sortDir' | 'page' | 'pageSize';
export type ListQuery = Omit<ListRequestsQuery, Defaulted> & { [K in Defaulted]-?: NonNullable<ListRequestsQuery[K]> };
