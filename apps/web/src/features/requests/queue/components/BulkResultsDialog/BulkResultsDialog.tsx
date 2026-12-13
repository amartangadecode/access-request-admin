import { isBulkFailure } from '@ping/api-client/access-requests';
import { failureReason, summarize } from '../../utils';
import { Button } from '@ping/core/primitives/Button';
import { Dialog } from '@ping/core/primitives/Dialog';
import { DECISION_VERB } from '../../../shared/mappers';
import type { BulkResultsDialogProps } from './BulkResultsDialog.types';
import styles from './BulkResultsDialog.module.css';

/** After a bulk decision: "3 of 5 approved", and why each failed item could not be decided. */
export function BulkResultsDialog({ results, decision, onClose }: BulkResultsDialogProps) {
  const failures = results.filter(isBulkFailure);
  return (
    <Dialog
      open
      onClose={onClose}
      closeLabel="Close dialog"
      title={`${DECISION_VERB[decision]}: results`}
      footer={
        <Button variant="primary" onClick={onClose}>
          Close
        </Button>
      }
    >
      <p role="status" className={styles.summary}>
        {summarize(results, decision)}
      </p>
      {failures.length > 0 && (
        <>
          <p>These could not be decided and stay selected:</p>
          <ul className={styles.failures}>
            {failures.map((f) => (
              <li key={f.requestId} className={styles.failure}>
                <span className={styles.id}>{f.requestId}</span>
                <span>{failureReason(f.reason)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Dialog>
  );
}
