import { ERROR_CODE, isAccessRequestsError } from '@ping/api-client/access-requests';
import { normalizeJustification, requiresJustification, validateDecision } from '@ping/access-requests-policy';
import type { AccessRequest, DecisionValue } from '@ping/api-client/access-requests';
import { useRef, useState } from 'react';
import { useDecideRequest } from '../../api';
import { formatDateTime } from '@ping/core/format';
import { DecisionAlert, DecisionFormDialog } from '../../../shared/components/DecisionFormDialog';
import { statusLabel } from '../../../shared/mappers';
import type { ConflictKind } from '../../RequestDetailPage.types';
import { conflictKind, failureMessage, isConflict } from '../../utils';
import styles from './DecisionDialog.module.css';

export interface DecisionDialogProps {
  /** The latest known record; after a conflict refresh this carries the new version. */
  request: AccessRequest;
  decision: DecisionValue;
  onClose: () => void;
  /** Called after the server accepted the decision (the cache is already updated). */
  onDecided: (updated: AccessRequest) => void;
  /** Refetches the record; resolves with it (or undefined if that failed). */
  refresh: () => Promise<AccessRequest | undefined>;
}

const VERB: Record<DecisionValue, string> = { APPROVE: 'Approve', DENY: 'Deny' };

/**
 * One decision on one request. Submitting and "not saved" follow the
 * mutation (isPending, isError); the two outcomes it can't express stay
 * local: a validation message under the field, and a 409 conflict, which is
 * only shown after the latest record has been loaded.
 */
export function DecisionDialog({ request, decision, onClose, onDecided, refresh }: DecisionDialogProps) {
  const decide = useDecideRequest();
  const [justification, setJustification] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const [conflict, setConflict] = useState<ConflictKind>();
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  const required = requiresJustification(decision, request);
  const submitting = decide.isPending;
  const finalConflict = conflict === ERROR_CODE.ALREADY_DECIDED;
  const errorCode = isAccessRequestsError(decide.error) ? decide.error.code : undefined;
  // Conflicts and 422s have their own messages; anything else is "not saved".
  const failed = decide.isError && !isConflict(errorCode) && errorCode !== ERROR_CODE.JUSTIFICATION_REQUIRED;

  const invalid = (message: string) => {
    setFieldError(message);
    fieldRef.current?.focus();
  };

  const submit = async () => {
    if (finalConflict) return;

    // Mirror the server's rule so the reviewer is blocked before any request.
    const validation = validateDecision({ decision, justification }, request);
    if (!validation.ok) {
      invalid(validation.message);
      return;
    }

    setFieldError(undefined);
    setConflict(undefined);
    try {
      const updated = await decide.mutateAsync({
        requestId: request.requestId,
        body: { decision, justification: normalizeJustification(justification), version: request.version },
      });
      onDecided(updated);
    } catch (error) {
      if (!isAccessRequestsError(error)) return;
      if (error.code === ERROR_CODE.JUSTIFICATION_REQUIRED) invalid(error.message);
      // Show the reviewer the current state, then explain what happened.
      if (isConflict(error.code)) setConflict(conflictKind(error.code, await refresh()));
    }
  };

  return (
    <DecisionFormDialog
      title={
        <>
          {VERB[decision]} <span className={styles.requestId}>{request.requestId}</span>
        </>
      }
      description={`${request.requester.name} → ${request.resource.name}`}
      justification={justification}
      onJustificationChange={(value) => {
        setJustification(value);
        setFieldError(undefined);
      }}
      fieldRef={fieldRef}
      fieldDescription="Recorded in the audit trail."
      required={required}
      fieldError={fieldError}
      readOnly={finalConflict}
      submitting={submitting}
      submitLabel={failed ? 'Try again' : VERB[decision]}
      failure={
        failed && (
          <DecisionAlert tone="danger" title="Your decision was not saved.">
            {failureMessage(errorCode)}
          </DecisionAlert>
        )
      }
      closeOnly={finalConflict}
      onSubmit={submit}
      onClose={onClose}
    >
      {conflict && <ConflictMessage kind={conflict} request={request} />}
    </DecisionFormDialog>
  );
}

function ConflictMessage({ kind, request }: { kind: ConflictKind; request: AccessRequest }) {
  if (kind === ERROR_CODE.STALE_VERSION) {
    return (
      <DecisionAlert tone="warning" title="This request changed while you were reviewing it.">
        The details now show the latest version. Check them, then submit again; your justification is kept.
      </DecisionAlert>
    );
  }
  const { decision } = request;
  return (
    <DecisionAlert tone="danger" title="Your decision was not saved.">
      {decision
        ? `${decision.decidedBy} already ${statusLabel(decision.outcome).toLowerCase()} this request on ${formatDateTime(decision.decidedAt)}.`
        : `This request is ${statusLabel(request.status).toLowerCase()} and can no longer be decided.`}
    </DecisionAlert>
  );
}
