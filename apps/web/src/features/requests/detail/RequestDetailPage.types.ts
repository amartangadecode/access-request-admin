import type { AccessRequest, ERROR_CODE } from '@ping/api-client/access-requests';
import type { ListStatus } from '@ping/core/composite/QueryTable';

/** One request as the detail views use it: the record, its loading state, and a way to reload it. */
export interface RequestHandle {
  data: AccessRequest | undefined;
  status: ListStatus;
  error: unknown;
  /** Fetches the latest record and resolves with it (undefined if that failed); used for conflict recovery. */
  refetch: () => Promise<AccessRequest | undefined>;
}

/** A 409: someone decided it first (final), or it changed and can be resubmitted. */
export type ConflictKind = typeof ERROR_CODE.ALREADY_DECIDED | typeof ERROR_CODE.STALE_VERSION;
