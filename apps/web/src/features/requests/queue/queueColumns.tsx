import { Badge } from '@ara/core/Badge';
import type { Column } from '@ara/core/Table';
import type { AccessRequest } from '@ara/contracts/access-requests';
import type { MouseEvent } from 'react';
import { URGENCY_LABEL, dueUrgency } from '../dueUrgency';
import { EMPTY, formatDate, orEmpty, priorityLabel, priorityTone, riskFlagLabel, riskFlagTone, statusLabel, statusTone, typeLabel } from '../labels';
import styles from './queue.module.css';

interface ColumnDeps {
  now: () => Date;
  /** href for opening a request in the panel (keeps open-in-new-tab working). */
  hrefFor: (requestId: string) => string;
  onOpen: (requestId: string) => void;
}

/**
 * Column ids for sortable columns equal the API's sortBy keys, so a header
 * click maps straight onto the query. Every column has a width: with the
 * table's fixed layout that keeps columns stable across pages, and a narrow
 * container scrolls the table sideways instead of crushing text.
 */
export function queueColumns({ now, hrefFor, onOpen }: ColumnDeps): Column<AccessRequest>[] {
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
      id: 'requester',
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
      id: 'resource',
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
      id: 'priority',
      header: 'Priority',
      sortable: true,
      firstSortDirection: 'desc',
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
      id: 'dueDate',
      header: 'Due',
      sortable: true,
      width: '11rem',
      cell: (r) => {
        const urgency = dueUrgency(r, now());
        return (
          <div className={styles.inline}>
            <span>{formatDate(r.dueDate)}</span>
            {urgency && <Badge tone={urgency === 'overdue' ? 'danger' : 'warning'}>{URGENCY_LABEL[urgency]}</Badge>}
          </div>
        );
      },
    },
    {
      id: 'requestedAt',
      header: 'Requested',
      sortable: true,
      firstSortDirection: 'desc',
      width: '8rem',
      cell: (r) => formatDate(r.requestedAt.slice(0, 10)),
    },
    {
      id: 'status',
      header: 'Status',
      width: '7rem',
      cell: (r) => <Badge tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge>,
    },
  ];
}
