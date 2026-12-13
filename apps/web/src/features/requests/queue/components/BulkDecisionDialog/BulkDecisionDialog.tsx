import { normalizeJustification } from '@ping/access-requests-policy';
import type { AccessRequest, BulkResult, DecisionValue } from '@ping/api-client/access-requests';
import { Button } from '@ping/core/primitives/Button';
import { Dialog } from '@ping/core/primitives/Dialog';
import { useRef, useState } from 'react';
import { useBulkDecide } from '../../api';
import { DecisionAlert, DecisionFormDialog } from '../../../shared/components/DecisionFormDialog';
import { BulkSummary } from '../BulkSummary/BulkSummary';
import { bulkJustificationError, bulkNeedsJustification } from '../../utils';
import styles from './BulkDecisionDialog.module.css';

interface BulkDecisionDialogProps {
  /** The selected requests, with the versions currently shown in the queue. */
  requests: AccessRequest[];
  decision: DecisionValue;
  onClose: () => void;
  /** The server answered with per-item results. */
  onResults: (results: BulkResult[]) => void;
}

const VERB: Record<DecisionValue, string> = { APPROVE: 'Approve', DENY: 'Deny' };
const MAX_LISTED = 8;

/**
 * One justification, one decision, many requests. The steps follow the
 * mutation: editing → submitting (isPending) → the summary (data) or, if
 * nothing was saved, an error with the draft kept for a retry (isError).
 */
export function BulkDecisionDialog({ requests, decision, onClose, onResults }: BulkDecisionDialogProps) {
  const bulkDecide = useBulkDecide();
  const [justification, setJustification] = useState('');
  const [fieldError, setFieldError] = useState<string>();
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  const { isPending: submitting, isError: failed, data } = bulkDecide;
  const required = bulkNeedsJustification(decision, requests);
  const count = requests.length;
  const noun = count === 1 ? 'request' : 'requests';

  const submit = () => {
    const error = bulkJustificationError(decision, requests, justification);
    if (error) {
      setFieldError(error);
      fieldRef.current?.focus();
      return;
    }
    bulkDecide.mutate(
      {
        decision,
        justification: normalizeJustification(justification),
        items: requests.map((r) => ({ requestId: r.requestId, version: r.version })),
      },
      { onSuccess: ({ results }) => onResults(results) },
    );
  };

  if (data) {
    return (
      <Dialog
        open
        onClose={onClose}
        closeLabel="Close dialog"
        title={`${VERB[decision]}: results`}
        footer={
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        }
      >
        <BulkSummary results={data.results} decision={decision} />
      </Dialog>
    );
  }

  return (
    <DecisionFormDialog
      title={`${VERB[decision]} ${count} ${noun}`}
      justification={justification}
      onJustificationChange={(value) => {
        setJustification(value);
        setFieldError(undefined);
      }}
      fieldRef={fieldRef}
      fieldDescription="One justification is recorded on every selected request."
      required={required}
      fieldError={fieldError}
      submitting={submitting}
      submitLabel={failed ? 'Try again' : `${VERB[decision]} ${count}`}
      failure={failed && <DecisionAlert tone="danger">Nothing was saved. Check your connection and try again.</DecisionAlert>}
      onSubmit={submit}
      onClose={onClose}
    >
      <ul className={styles.ids} aria-label={`Selected ${noun}`}>
        {requests.slice(0, MAX_LISTED).map((r) => (
          <li key={r.requestId} className={styles.id}>
            {r.requestId}
          </li>
        ))}
        {count > MAX_LISTED && <li className={styles.id}>+{count - MAX_LISTED} more</li>}
      </ul>
    </DecisionFormDialog>
  );
}
