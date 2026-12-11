import { isAccessRequestsError } from '@ara/api-client/access-requests';
import { Button } from '@ara/core/Button';
import { Dialog } from '@ara/core/Dialog';
import { TextArea } from '@ara/core/TextArea';
import {
  isDecidable,
  normalizeJustification,
  requiresJustification,
  validateDecision,
  type AccessRequest,
  type DecisionValue,
} from '@ara/contracts/access-requests';
import { useReducer, useRef, type FormEvent } from 'react';
import { useServices } from '../../../app/services';
import { formatDateTime, statusLabel } from '../labels';
import { canSubmit, decisionReducer, initialDecisionState, type ConflictKind } from './decisionReducer';
import styles from './DecisionDialog.module.css';

export interface DecisionDialogProps {
  /** The latest known record; after a conflict refresh this carries the new version. */
  request: AccessRequest;
  decision: DecisionValue;
  onClose: () => void;
  /** Called only with the server's 200 response: nothing is shown as decided before that. */
  onDecided: (updated: AccessRequest) => void;
  /** Refetches the record; resolves with it (or undefined if that failed). */
  refresh: () => Promise<AccessRequest | undefined>;
}

const VERB: Record<DecisionValue, string> = { APPROVE: 'Approve', DENY: 'Deny' };

export function DecisionDialog({ request, decision, onClose, onDecided, refresh }: DecisionDialogProps) {
  const { accessRequests, currentUser } = useServices();
  const [state, dispatch] = useReducer(decisionReducer, initialDecisionState);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  // Guards double submit between the click and the re-render that disables the button.
  const inFlight = useRef(false);

  const required = requiresJustification(decision, request);
  const submitting = state.phase === 'submitting';
  const finalConflict = state.conflict === 'ALREADY_DECIDED';

  const invalid = (message: string) => {
    dispatch({ type: 'invalid', message });
    fieldRef.current?.focus();
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (inFlight.current || !canSubmit(state)) return;

    // Mirror the server's rule so the reviewer is blocked before any request.
    const validation = validateDecision({ decision, justification: state.justification }, request);
    if (!validation.ok) {
      invalid(validation.message);
      return;
    }

    inFlight.current = true;
    dispatch({ type: 'submit' });
    try {
      const updated = await accessRequests.decide(
        request.requestId,
        { decision, justification: normalizeJustification(state.justification), version: request.version },
        { actor: currentUser.name },
      );
      onDecided(updated);
    } catch (error) {
      const code = isAccessRequestsError(error) ? error.code : undefined;
      if (code === 'JUSTIFICATION_REQUIRED' && isAccessRequestsError(error)) {
        invalid(error.message);
      } else if (code === 'ALREADY_DECIDED' || code === 'STALE_VERSION') {
        // Show the reviewer the current state, then explain what happened.
        const latest = await refresh();
        const kind: ConflictKind = latest && !isDecidable(latest) ? 'ALREADY_DECIDED' : code;
        dispatch({ type: 'conflict', kind });
      } else if (code === 'NOT_FOUND') {
        dispatch({ type: 'failed', message: 'This request no longer exists.' });
      } else {
        dispatch({ type: 'failed', message: 'Check your connection and try again.' });
      }
    } finally {
      inFlight.current = false;
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!submitting}
      closeLabel="Close"
      title={`${VERB[decision]} ${request.requestId}`}
      description={`${request.requester.name} → ${request.resource.name}`}
      footer={
        finalConflict ? (
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="decision-form" disabled={submitting} aria-busy={submitting}>
              {state.phase === 'failed' ? `Try again` : VERB[decision]}
            </Button>
          </>
        )
      }
    >
      <form id="decision-form" className={styles.form} onSubmit={submit} noValidate>
        {state.conflict && <ConflictMessage kind={state.conflict} request={request} />}
        {state.phase === 'failed' && (
          <div className={styles.alert} data-tone="danger" role="alert">
            <p className={styles.alertTitle}>Your decision was not saved.</p>
            <p>{state.failure}</p>
          </div>
        )}
        <TextArea
          ref={fieldRef}
          label={required ? 'Justification (required)' : 'Justification (optional)'}
          description="Recorded in the audit trail."
          value={state.justification}
          onChange={(e) => dispatch({ type: 'edit', justification: e.target.value })}
          error={state.fieldError}
          readOnly={finalConflict || submitting}
          aria-required={required}
          autoFocus
          rows={4}
        />
      </form>
    </Dialog>
  );
}

function ConflictMessage({ kind, request }: { kind: ConflictKind; request: AccessRequest }) {
  if (kind === 'STALE_VERSION') {
    return (
      <div className={styles.alert} data-tone="warning" role="alert">
        <p className={styles.alertTitle}>This request changed while you were reviewing it.</p>
        <p>The details now show the latest version. Check them, then submit again; your justification is kept.</p>
      </div>
    );
  }
  const { decision } = request;
  return (
    <div className={styles.alert} data-tone="danger" role="alert">
      <p className={styles.alertTitle}>Your decision was not saved.</p>
      <p>
        {decision
          ? `${decision.decidedBy} already ${statusLabel(decision.outcome).toLowerCase()} this request on ${formatDateTime(decision.decidedAt)}.`
          : `This request is ${statusLabel(request.status).toLowerCase()} and can no longer be decided.`}
      </p>
    </div>
  );
}
