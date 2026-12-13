import { isDecidable } from '../shared/rules';
import { ERROR_CODE, type AccessRequest } from '@ping/api-client/access-requests';
import { formatDateTime } from '@ping/core/format';
import { statusLabel } from '../shared/mappers';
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

/** What a 409 means for the reviewer: something changed (resubmit) or someone decided first (final). */
export function conflictAlert(kind: ConflictKind, request: AccessRequest): { tone: 'warning' | 'danger'; title: string; message: string } {
  if (kind === ERROR_CODE.STALE_VERSION) {
    return {
      tone: 'warning',
      title: 'This request changed while you were reviewing it.',
      message: 'The details now show the latest version. Check them, then submit again; your justification is kept.',
    };
  }
  const { decision } = request;
  return {
    tone: 'danger',
    title: 'Your decision was not saved.',
    message: decision
      ? `${decision.decidedBy} already ${statusLabel(decision.outcome).toLowerCase()} this request on ${formatDateTime(decision.decidedAt)}.`
      : `This request is ${statusLabel(request.status).toLowerCase()} and can no longer be decided.`,
  };
}
