import { type AccessRequest, DECISION, isBulkFailure, type DecisionValue } from '@ping/api-client/access-requests';
import { Button } from '@ping/core/primitives/Button';
import { useState } from 'react';
import { BulkDecisionDialog } from '../BulkDecisionDialog';
import type { BulkActionsProps } from './BulkActions.types';
import styles from './BulkActions.module.css';

/**
 * The floating bar while rows are selected (count, Approve, Deny, Clear). Choosing a
 * decision opens the bulk dialog with the selected rows; failures stay selected for a retry.
 */
export function BulkActions({ bulk }: BulkActionsProps) {
  // The rows the dialog was opened with: a refresh can't change what the reviewer is deciding on.
  const [batch, setBatch] = useState<{ decision: DecisionValue; requests: AccessRequest[] } | null>(null);
  const { selectedRows } = bulk;
  const start = (decision: DecisionValue) => setBatch({ decision, requests: selectedRows });

  if (batch) {
    return (
      <BulkDecisionDialog
        requests={batch.requests}
        decision={batch.decision}
        onClose={() => setBatch(null)}
        // Failures stay selected for a retry; successes are done.
        onResults={(results) => bulk.select(new Set(results.filter(isBulkFailure).map((r) => r.requestId)))}
      />
    );
  }
  if (selectedRows.length === 0) return null;

  return (
    <section className={styles.bar} aria-label="Bulk actions">
      <span className={styles.count} role="status">
        {selectedRows.length} selected
      </span>
      <Button variant="primary" onClick={() => start(DECISION.APPROVE)}>
        Approve
      </Button>
      <Button onClick={() => start(DECISION.DENY)}>Deny</Button>
      <button type="button" className={styles.clear} aria-label="Clear selection" onClick={bulk.clear}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
    </section>
  );
}
