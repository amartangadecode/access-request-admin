import { BULK_OUTCOME, isBulkFailure } from '@ping/api-client/access-requests';
import { orEmpty } from '@ping/core/format';
import { Button } from '@ping/core/primitives/Button';
import { Dialog } from '@ping/core/primitives/Dialog';
import { useId } from 'react';
import { DECISION_VERB, statusLabel } from '../../../shared/mappers';
import { decisionOutcome } from '../../../shared/rules';
import { failureReason, summarize } from '../../utils';
import type { BulkResultsDialogProps } from './BulkResultsDialog.types';
import styles from './BulkResultsDialog.module.css';

/**
 * After a bulk decision: what was decided and what wasn't, each request named
 * by its ID, resource and requester, with the reason for every failure.
 */
export function BulkResultsDialog({ results, decision, requests, onClose }: BulkResultsDialogProps) {
  const byId = new Map(requests.map((r) => [r.requestId, r]));
  const succeeded = results.filter((r) => r.outcome === BULK_OUTCOME.SUCCESS);
  const failed = results.filter(isBulkFailure);
  const outcome = statusLabel(decisionOutcome(decision)); // "Approved" / "Denied"
  const succeededId = useId();
  const failedId = useId();

  const what = (requestId: string) => {
    const request = byId.get(requestId);
    return request ? (
      <span className={styles.what}>
        {orEmpty(request.resource.name)}
        <span className={styles.muted}> · {orEmpty(request.requester.name)}</span>
      </span>
    ) : (
      <span className={styles.what} />
    );
  };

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

      {succeeded.length > 0 && (
        <section aria-labelledby={succeededId}>
          <h3 id={succeededId} className={styles.heading}>
            {outcome} ({succeeded.length})
          </h3>
          <ul className={styles.list}>
            {succeeded.map((r) => (
              <li key={r.requestId} className={styles.item} data-tone="success">
                <span className={styles.id}>{r.requestId}</span>
                {what(r.requestId)}
              </li>
            ))}
          </ul>
        </section>
      )}

      {failed.length > 0 && (
        <section aria-labelledby={failedId}>
          <h3 id={failedId} className={styles.heading}>
            Not {outcome.toLowerCase()} ({failed.length})
          </h3>
          <ul className={styles.list}>
            {failed.map((r) => (
              <li key={r.requestId} className={styles.item} data-tone="danger">
                <span className={styles.id}>{r.requestId}</span>
                {what(r.requestId)}
                <span className={styles.reason}>{failureReason(r.reason)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Dialog>
  );
}
