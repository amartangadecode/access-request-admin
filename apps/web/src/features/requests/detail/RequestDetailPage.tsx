import { Breadcrumbs } from '@ping/core/primitives/Breadcrumbs';
import { Link, useLocation, useParams } from 'react-router';
import { routerLink } from '../../../app/routerLink';
import { cameFromQueue, queueHref } from '../shared/queueLocation';
import { useRequest } from './api';
import { DecisionControls } from './components/DecisionControls';
import { RequestContent } from './components/RequestDetail';
import styles from './RequestDetailPage.module.css';

/**
 * Full-page view of one request (/requests/:requestId): for deep links,
 * audit references and new tabs. The drawer's content in the split layout.
 *
 * Opened from the queue: a "Back to requests" link to that exact view.
 * Opened directly (link, bookmark, new tab): a breadcrumb for orientation.
 */
export function RequestDetailPage() {
  const { requestId = '' } = useParams();
  const location = useLocation();
  const request = useRequest(requestId);

  return (
    <div className={styles.page}>
      {cameFromQueue(location.state) ? (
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
      ) : (
        <Breadcrumbs
          label="Breadcrumb"
          items={[{ label: 'Requests', href: queueHref(location.state) }, { label: <span className={styles.id}>{requestId}</span> }]}
          renderLink={routerLink}
        />
      )}
      <RequestContent request={request} layout="split" placeholderTitle={requestId} actions={<DecisionControls request={request} />} />
    </div>
  );
}
