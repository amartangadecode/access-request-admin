// Friendly names over the generated schema. Never edit schema.gen.ts by hand:
// change openapi/access-requests.yaml and run `npm run generate`.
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

import type { paths } from './schema.gen';

/** Query parameters of GET /requests. */
export type ListRequestsQuery = NonNullable<paths['/requests']['get']['parameters']['query']>;
