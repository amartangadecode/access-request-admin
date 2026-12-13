import { normalizeJustification } from '../../../shared/rules';
import { useState } from 'react';
import { useBulkDecide } from '../../api';
import { DecisionAlert } from '../../../shared/components/DecisionAlert';
import { DecisionFormDialog } from '../../../shared/components/DecisionFormDialog';
import { DECISION_VERB } from '../../../shared/mappers';
import { BulkResultsDialog } from '../BulkResultsDialog';
import { bulkJustificationError, bulkNeedsJustification } from '../../utils';
import type { BulkDecisionDialogProps } from './BulkDecisionDialog.types';
import { RequestBrief } from '../../../shared/components/RequestBrief';
import styles from './BulkDecisionDialog.module.css';

/**
 * One justification, one decision, many requests. The steps follow the
 * mutation: editing → submitting (isPending) → the summary (data) or, if
 * nothing was saved, an error with the draft kept for a retry (isError).
 */
export function BulkDecisionDialog({ requests, decision, onClose, onResults }: BulkDecisionDialogProps) {
  const bulkDecide = useBulkDecide();
  const [justification, setJustification] = useState('');
  const [fieldError, setFieldError] = useState<string>();

  const { isPending: submitting, isError: failed, data } = bulkDecide;
  const required = bulkNeedsJustification(decision, requests);
  const count = requests.length;
  const noun = count === 1 ? 'request' : 'requests';

  const submit = () => {
    const error = bulkJustificationError(decision, requests, justification);
    if (error) {
      setFieldError(error);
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

  if (data) return <BulkResultsDialog results={data.results} decision={decision} requests={requests} onClose={onClose} />;

  return (
    <DecisionFormDialog
      title={`${DECISION_VERB[decision]} ${count} ${noun}`}
      justification={justification}
      onJustificationChange={(value) => {
        setJustification(value);
        setFieldError(undefined);
      }}
      fieldDescription="One justification is recorded on every selected request."
      required={required}
      fieldError={fieldError}
      submitting={submitting}
      submitLabel={`${DECISION_VERB[decision]} ${count}`}
      failure={failed && <DecisionAlert tone="danger">Nothing was saved. Check your connection and try again.</DecisionAlert>}
      onSubmit={submit}
      onClose={onClose}
    >
      {/* Every selected request, so the reviewer sees exactly what they are deciding (scrolls when long). */}
      <ul className={styles.list} aria-label={`Selected ${noun}`}>
        {requests.map((r) => (
          <li key={r.requestId} className={styles.item}>
            <RequestBrief request={r} />
          </li>
        ))}
      </ul>
    </DecisionFormDialog>
  );
}
