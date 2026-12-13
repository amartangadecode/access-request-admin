import { Badge } from '@ping/core/primitives/Badge';
import type { Column } from '@ping/core/primitives/Table';
import { decisionOutcome } from '@ping/access-requests-policy';
import { DECISION, SORT_DIRECTION, SORT_KEY, type AccessRequest } from '@ping/api-client/access-requests';
import type { MouseEvent } from 'react';
import type { RowStatusOverride } from '../QueuePage.types';
import { EMPTY, formatDate, orEmpty } from '@ping/core/format';
import {
  priorityLabel,
  priorityTone,
  riskFlagLabel,
  riskFlagTone,
  statusLabel,
  statusTone,
  typeLabel,
  requestUrgency,
  URGENCY_LABEL,
  URGENCY_TONE,
} from '../../shared/mappers';
import styles from './queueColumns.module.css';

interface ColumnDeps {
  /** The request's own URL, used by modified clicks (new tab) and copy-link. */
  hrefFor: (requestId: string) => string;
  onOpen: (requestId: string) => void;
  /** Optimistic status for rows being decided in bulk. */
  statusOverride?: (requestId: string) => RowStatusOverride | undefined;
}

/**
 * Column ids for sortable columns equal the API's sortBy keys, so a header
 * click maps straight onto the query. Every column has a width: with the
 * table's fixed layout that keeps columns stable across pages, and a narrow
 * container scrolls the table sideways instead of crushing text.
 */
export function queueColumns({ hrefFor, onOpen, statusOverride }: ColumnDeps): Column<AccessRequest>[] {
  const open = (requestId: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    // Plain click opens the panel; modified clicks keep browser behavior (new tab etc.).
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    onOpen(requestId);
  };

  return [
    {
      id: 'request',
      header: 'Request',
      width: '7.5rem',
      cell: (r) => (
        <a href={hrefFor(r.requestId)} onClick={open(r.requestId)} className={styles.requestLink} data-request-link={r.requestId}>
          {r.requestId}
        </a>
      ),
    },
    {
      id: SORT_KEY.requester,
      header: 'Requester',
      sortable: true,
      width: '12rem',
      cell: (r) => (
        <div className={styles.stack}>
          <span>{orEmpty(r.requester.name)}</span>
          <span className={styles.secondary}>{orEmpty(r.requester.department)}</span>
        </div>
      ),
    },
    {
      id: SORT_KEY.resource,
      header: 'Resource',
      sortable: true,
      width: '14rem',
      cell: (r) => (
        <div className={styles.stack}>
          <span>{orEmpty(r.resource.name)}</span>
          <span className={styles.secondary}>
            {typeLabel(r.type)} · {orEmpty(r.resource.system)}
          </span>
        </div>
      ),
    },
    {
      id: SORT_KEY.priority,
      header: 'Priority',
      sortable: true,
      firstSortDirection: SORT_DIRECTION.desc,
      width: '7rem',
      cell: (r) => <Badge tone={priorityTone(r.priority)}>{priorityLabel(r.priority)}</Badge>,
    },
    {
      id: 'risk',
      header: 'Risk',
      width: '9.5rem',
      cell: (r) =>
        r.riskFlags?.length ? (
          <div className={styles.badges}>
            {r.riskFlags.map((flag) => (
              <Badge key={flag} tone={riskFlagTone(flag)}>
                {riskFlagLabel(flag)}
              </Badge>
            ))}
          </div>
        ) : (
          <span className={styles.secondary}>{EMPTY}</span>
        ),
    },
    {
      id: SORT_KEY.dueDate,
      header: 'Due',
      sortable: true,
      width: '11rem',
      cell: (r) => {
        const urgency = requestUrgency(r);
        return (
          <div className={styles.inline}>
            <span>{formatDate(r.dueDate)}</span>
            {urgency && <Badge tone={URGENCY_TONE[urgency]}>{URGENCY_LABEL[urgency]}</Badge>}
          </div>
        );
      },
    },
    {
      id: SORT_KEY.requestedAt,
      header: 'Requested',
      sortable: true,
      firstSortDirection: SORT_DIRECTION.desc,
      width: '8rem',
      cell: (r) => formatDate(r.requestedAt.slice(0, 10)),
    },
    {
      id: 'status',
      header: 'Status',
      width: '7rem',
      cell: (r) => {
        const override = statusOverride?.(r.requestId);
        if (override && !override.confirmed) {
          // Optimistic: shows the decision is under way, never claims its outcome.
          return <Badge tone="info">{override.decision === DECISION.APPROVE ? 'Approving…' : 'Denying…'}</Badge>;
        }
        const status = override ? decisionOutcome(override.decision) : r.status;
        return <Badge tone={statusTone(status)}>{statusLabel(status)}</Badge>;
      },
    },
  ];
}
