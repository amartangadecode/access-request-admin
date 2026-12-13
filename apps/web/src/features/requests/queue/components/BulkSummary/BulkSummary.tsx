import { isBulkFailure, type BulkResult, type DecisionValue } from '@ping/api-client/access-requests';
import { failureReason, summarize } from '../../utils';
import styles from './BulkSummary.module.css';

interface BulkSummaryProps {
  results: BulkResult[];
  decision: DecisionValue;
}

/** "3 of 5 approved", and why each failed item could not be decided. */
export function BulkSummary({ results, decision }: BulkSummaryProps) {
  const failures = results.filter(isBulkFailure);
  return (
    <>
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
    </>
  );
}
