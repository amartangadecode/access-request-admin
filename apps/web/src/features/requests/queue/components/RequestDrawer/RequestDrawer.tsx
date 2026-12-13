import { Drawer } from '@ping/core/primitives/Drawer';
import { Link, useLocation } from 'react-router';
import { setParams } from '@ping/core/url';
import type { QueueLocationState } from '../../../shared/queueLocation';
import styles from './RequestDrawer.module.css';
import { RequestReview } from '../../../detail';

interface RequestDrawerProps {
  requestId: string;
  onClose: () => void;
}

/**
 * The request in a modal drawer over the queue. Modal on purpose: while a
 * request is open the queue's filters, sort and page cannot change under it,
 * so the open request can never disappear from the list it was opened from.
 */
export function RequestDrawer({ requestId, onClose }: RequestDrawerProps) {
  const { search } = useLocation();
  // The queue's view without the open request: Back from the full page returns to the list.
  const state: QueueLocationState = { queueSearch: setParams(new URLSearchParams(search), { selected: undefined }).toString() };

  return (
    <RequestReview requestId={requestId}>
      <Drawer
        open
        onClose={onClose}
        // Back to the request's row, also when the drawer was opened from a link or the URL.
        finalFocus={() => document.querySelector<HTMLElement>(`[data-request-link="${CSS.escape(requestId)}"]`)}
        closeLabel="Close details"
        title={
          <>
            <span className={styles.context}>Requests /</span> <span className={styles.id}>{requestId}</span>
          </>
        }
        headerActions={
          <Link
            to={`/requests/${encodeURIComponent(requestId)}`}
            state={state}
            className={styles.iconLink}
            aria-label="Open full page"
            title="Open full page"
          >
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              <path
                d="M9.5 2.5h4v4M13.5 2.5 8 8M6.5 3.5h-3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-3"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        }
        footer={<RequestReview.Actions />}
      >
        <RequestReview.Details layout="stacked" />
      </Drawer>
    </RequestReview>
  );
}
