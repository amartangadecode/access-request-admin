import { ERROR_CODE, isAccessRequestsError } from '@ping/api-client/access-requests';
import { normalizeJustification, isJustificationRequired, validateDecision } from '../../../shared/rules';
import { useRef, useState } from 'react';
import { useDecideRequest } from '../../api';
import { DecisionAlert } from '../../../shared/components/DecisionAlert';
import { DecisionFormDialog } from '../../../shared/components/DecisionFormDialog';
import { DECISION_VERB } from '../../../shared/mappers';
import type { ConflictKind } from '../../RequestDetailPage.types';
import { conflictAlert, conflictKind, failureMessage, isConflict } from '../../utils';
import type { DecisionDialogProps } from './DecisionDialog.types';
import styles from './DecisionDialog.module.css';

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

  const required = isJustificationRequired(decision, request);
  const alert = conflict && conflictAlert(conflict, request);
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
          {DECISION_VERB[decision]} <span className={styles.requestId}>{request.requestId}</span>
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
      submitLabel={failed ? 'Try again' : DECISION_VERB[decision]}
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
      {alert && (
        <DecisionAlert tone={alert.tone} title={alert.title}>
          {alert.message}
        </DecisionAlert>
      )}
    </DecisionFormDialog>
  );
}
