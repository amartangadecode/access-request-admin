import { isAccessRequestsError } from '@ara/api-client/access-requests';
import { Button } from '@ara/core/Button';
import { Spinner } from '@ara/core/Spinner';
import { isDecidable, type AccessRequest, type DecisionValue } from '@ara/contracts/access-requests';
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { useServices } from '../../../app/services';
import { DecisionDialog } from '../decision/DecisionDialog';
import { statusLabel } from '../labels';
import { RequestDetail } from './RequestDetail';
import styles from './RequestPanel.module.css';
import { useRequest } from './useRequest';

interface RequestPanelProps {
  requestId: string;
  onClose: () => void;
  /** After a successful decision, so the queue can refresh. */
  onDecided: (updated: AccessRequest) => void;
}

/**
 * Detail side panel: a non-modal region next to the queue (no focus trap, so
 * the reviewer can move between list and detail). Focus moves to its heading
 * when it opens; Esc closes it.
 */
export function RequestPanel({ requestId, onClose, onDecided }: RequestPanelProps) {
  const { accessRequests, now } = useServices();
  const request = useRequest(accessRequests, requestId);
  const [decision, setDecision] = useState<DecisionValue | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, [requestId]);

  const onKeyDown = (event: KeyboardEvent) => {
    // Esc inside the decision dialog belongs to the dialog.
    if (event.key === 'Escape' && !(event.target as Element).closest('dialog')) onClose();
  };

  const { data } = request;
  const notFound = isAccessRequestsError(request.error) && request.error.code === 'NOT_FOUND';

  return (
    <aside className={styles.panel} aria-labelledby={titleId} onKeyDown={onKeyDown}>
      <div className={styles.header}>
        <h2 id={titleId} ref={titleRef} tabIndex={-1} className={styles.title}>
          {requestId}
        </h2>
        <button type="button" className={styles.close} aria-label="Close details" onClick={onClose}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
            <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      <div className={styles.body} aria-busy={request.status === 'loading'}>
        {!data && request.status === 'loading' && (
          <div className={styles.center}>
            <Spinner label="Loading request" showLabel />
          </div>
        )}
        {!data && request.status === 'error' && (
          <div className={styles.center} role="alert">
            <p>{notFound ? 'This request does not exist.' : 'The request could not be loaded.'}</p>
            {!notFound && (
              <Button variant="primary" onClick={() => void request.refetch()}>
                Retry
              </Button>
            )}
          </div>
        )}
        {data && <RequestDetail request={data} now={now()} />}
      </div>

      {data && isDecidable(data) && (
        <div className={styles.actions}>
          <Button variant="primary" onClick={() => setDecision('APPROVE')}>
            Approve
          </Button>
          <Button onClick={() => setDecision('DENY')}>Deny</Button>
        </div>
      )}

      {/* Confirms a decision to screen readers once the server has accepted it. */}
      <p role="status" className={styles.srOnly}>
        {announcement}
      </p>

      {data && decision && (
        <DecisionDialog
          key={decision}
          request={data}
          decision={decision}
          onClose={() => setDecision(null)}
          refresh={request.refetch}
          onDecided={(updated) => {
            request.setData(updated);
            setDecision(null);
            setAnnouncement(`${updated.requestId} ${statusLabel(updated.status).toLowerCase()}.`);
            onDecided(updated);
          }}
        />
      )}
    </aside>
  );
}
