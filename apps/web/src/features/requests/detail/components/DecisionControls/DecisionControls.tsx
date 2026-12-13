import { Button } from '@ping/core/primitives/Button';
import { VisuallyHidden } from '@ping/core/primitives/VisuallyHidden';
import { isDecidable } from '@ping/access-requests-policy';
import { DECISION, type DecisionValue } from '@ping/api-client/access-requests';
import { useState } from 'react';
import type { RequestHandle } from '../../RequestDetailPage.types';
import { formatDateTime } from '@ping/core/format';
import { statusLabel } from '../../../shared/mappers';
import { DecisionDialog } from '../DecisionDialog/DecisionDialog';
import styles from './DecisionControls.module.css';

interface DecisionControlsProps {
  request: RequestHandle;
}

/**
 * Approve / Deny for a pending request, or the outcome once it is decided.
 * Owns the decision dialog; shared by the drawer and the full page.
 */
export function DecisionControls({ request }: DecisionControlsProps) {
  const [decision, setDecision] = useState<DecisionValue | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const { data } = request;
  if (!data) return null;

  return (
    <>
      {isDecidable(data) ? (
        <>
          <Button variant="primary" onClick={() => setDecision(DECISION.APPROVE)}>
            Approve
          </Button>
          <Button onClick={() => setDecision(DECISION.DENY)}>Deny</Button>
        </>
      ) : (
        <p className={styles.outcome}>
          {data.decision
            ? `${statusLabel(data.decision.outcome)} by ${data.decision.decidedBy} on ${formatDateTime(data.decision.decidedAt)}`
            : statusLabel(data.status)}
        </p>
      )}

      {/* Confirms a decision to screen readers once the server has accepted it. */}
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>

      {decision && (
        <DecisionDialog
          key={decision}
          request={data}
          decision={decision}
          onClose={() => setDecision(null)}
          refresh={request.refetch}
          onDecided={(updated) => {
            setDecision(null);
            setAnnouncement(`${updated.requestId} ${statusLabel(updated.status).toLowerCase()}.`);
          }}
        />
      )}
    </>
  );
}
