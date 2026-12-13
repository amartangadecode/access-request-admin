import { Link, useLocation, useParams } from 'react-router';
import { queueHref } from '../shared/queueLocation';
import { RequestReview } from './components/RequestReview';
import styles from './RequestDetailPage.module.css';

/**
 * Full-page view of one request (/requests/:requestId): for deep links,
 * audit references and new tabs. The drawer's content in the split layout.
 *
 * "Back to requests" returns to the queue view it was opened from (carried in
 * router state), or to the default queue when opened directly (link, new tab).
 */
export function RequestDetailPage() {
  const { requestId = '' } = useParams();
  const location = useLocation();

  return (
    <div className={styles.page}>
      <Link to={queueHref(location.state)} className={styles.back}>
        <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
          <path
            d="M10 3.5 5.5 8l4.5 4.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        Back to requests
      </Link>
      <RequestReview requestId={requestId}>
        <RequestReview.Details layout="split" placeholderTitle={requestId} actions={<RequestReview.Actions />} />
      </RequestReview>
    </div>
  );
}
