import { isDecidable } from '@ping/access-requests-policy';
import { ERROR_CODE, type AccessRequest } from '@ping/api-client/access-requests';
import type { ConflictKind } from './RequestDetailPage.types';

/* How a single decision's failures are explained, as pure functions. */

export const isConflict = (code: string | undefined): code is ConflictKind =>
  code === ERROR_CODE.ALREADY_DECIDED || code === ERROR_CODE.STALE_VERSION;

/**
 * Which conflict to show, judged by the freshly loaded record: a stale
 * version whose latest record is no longer pending was in fact decided.
 */
export const conflictKind = (code: ConflictKind, latest: AccessRequest | undefined): ConflictKind =>
  latest && !isDecidable(latest) ? ERROR_CODE.ALREADY_DECIDED : code;

/** Why a decision that wasn't a conflict or a validation error did not land. */
export const failureMessage = (code: string | undefined): string =>
  code === ERROR_CODE.NOT_FOUND ? 'This request no longer exists.' : 'Check your connection and try again.';
