import { DECISION } from '@ping/api-client/access-requests';
import { formatDateTime } from '@ping/core/format';
import { Button } from '@ping/core/primitives/Button';
import { VisuallyHidden } from '@ping/core/primitives/VisuallyHidden';
import { statusLabel } from '../../../shared/mappers';
import { isDecidable } from '../../../shared/rules';
import styles from './RequestActions.module.css';
import { useRequestReview } from '../RequestReview/RequestReviewContext';

/** Approve / Deny for a pending request, or the outcome once it is decided. */
export function RequestActions() {
  const { request, startDecision, announcement } = useRequestReview();
  const { data } = request;

  return (
    <>
      {data &&
        (isDecidable(data) ? (
          <>
            <Button variant="primary" onClick={() => startDecision(DECISION.APPROVE)}>
              Approve
            </Button>
            <Button onClick={() => startDecision(DECISION.DENY)}>Deny</Button>
          </>
        ) : (
          <p className={styles.outcome}>
            {data.decision
              ? `${statusLabel(data.decision.outcome)} by ${data.decision.decidedBy} on ${formatDateTime(data.decision.decidedAt)}`
              : statusLabel(data.status)}
          </p>
        ))}
      {/* Next to the buttons, so it stays inside the drawer (outside a modal, it would be silenced). */}
      <VisuallyHidden role="status">{announcement}</VisuallyHidden>
    </>
  );
}
