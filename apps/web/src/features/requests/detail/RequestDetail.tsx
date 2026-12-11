import { Badge } from '@ara/core/Badge';
import type { AccessRequest } from '@ara/contracts/access-requests';
import { URGENCY_LABEL, dueUrgency } from '../dueUrgency';
import {
  EMPTY,
  formatDate,
  formatDateTime,
  humanize,
  orEmpty,
  priorityLabel,
  priorityTone,
  riskFlagDescription,
  riskFlagLabel,
  riskFlagTone,
  statusLabel,
  statusTone,
  typeLabel,
} from '../labels';
import styles from './RequestDetail.module.css';

interface RequestDetailProps {
  request: AccessRequest;
  now: Date;
  /** Heading level for sections, so the content fits any container (panel, page, modal). */
  headingLevel?: 2 | 3;
}

/**
 * Everything a reviewer needs to decide, as pure content: no fetching, no
 * actions, no layout. Every optional field has a visible fallback.
 */
export function RequestDetail({ request, now, headingLevel = 3 }: RequestDetailProps) {
  const H = `h${headingLevel}` as const;
  const urgency = dueUrgency(request, now);
  const flags = request.riskFlags ?? [];

  return (
    <div className={styles.detail}>
      <div className={styles.summary}>
        <Badge tone={statusTone(request.status)}>{statusLabel(request.status)}</Badge>
        <Badge tone={priorityTone(request.priority)}>{priorityLabel(request.priority)} priority</Badge>
        <Badge>{typeLabel(request.type)}</Badge>
        {urgency && <Badge tone={urgency === 'overdue' ? 'danger' : 'warning'}>{URGENCY_LABEL[urgency]}</Badge>}
      </div>

      <section className={styles.section}>
        <H className={styles.sectionTitle}>Request</H>
        <dl className={styles.fields}>
          <dt>Requested</dt>
          <dd>{formatDateTime(request.requestedAt)}</dd>
          <dt>Due</dt>
          <dd>{formatDate(request.dueDate)}</dd>
        </dl>
      </section>

      <section className={styles.section}>
        <H className={styles.sectionTitle}>Requester</H>
        <dl className={styles.fields}>
          <dt>Name</dt>
          <dd>{orEmpty(request.requester.name)}</dd>
          <dt>Department</dt>
          <dd>{orEmpty(request.requester.department)}</dd>
          <dt>Manager</dt>
          <dd>{orEmpty(request.requester.manager)}</dd>
        </dl>
      </section>

      <section className={styles.section}>
        <H className={styles.sectionTitle}>Resource</H>
        <dl className={styles.fields}>
          <dt>Name</dt>
          <dd>{orEmpty(request.resource.name)}</dd>
          <dt>System</dt>
          <dd>{orEmpty(request.resource.system)}</dd>
          <dt>Type</dt>
          <dd>{request.resource.type ? humanize(request.resource.type) : EMPTY}</dd>
        </dl>
      </section>

      <section className={styles.section}>
        <H className={styles.sectionTitle}>Justification</H>
        {request.requesterJustification?.trim() ? (
          <p className={styles.prose}>{request.requesterJustification}</p>
        ) : (
          <p className={styles.muted}>No justification was given.</p>
        )}
      </section>

      <section className={styles.section}>
        <H className={styles.sectionTitle}>Risk</H>
        {flags.length === 0 ? (
          <p className={styles.muted}>No risk flags.</p>
        ) : (
          <ul className={styles.flags}>
            {flags.map((flag) => (
              <li key={flag} className={styles.flag}>
                <Badge tone={riskFlagTone(flag)}>{riskFlagLabel(flag)}</Badge>
                {riskFlagDescription(flag) && <span>{riskFlagDescription(flag)}</span>}
                {flag === 'SOD_CONFLICT' && request.sodConflict && (
                  <div className={styles.sod}>
                    Conflicts with <strong>{request.sodConflict.conflictsWith}</strong>. Policy: {request.sodConflict.policy}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {request.decision && (
        <section className={styles.section}>
          <H className={styles.sectionTitle}>Decision</H>
          <dl className={styles.fields}>
            <dt>Outcome</dt>
            <dd>
              <Badge tone={statusTone(request.decision.outcome)}>{statusLabel(request.decision.outcome)}</Badge>
            </dd>
            <dt>By</dt>
            <dd>{orEmpty(request.decision.decidedBy)}</dd>
            <dt>When</dt>
            <dd>{formatDateTime(request.decision.decidedAt)}</dd>
            <dt>Justification</dt>
            <dd className={styles.prose}>{orEmpty(request.decision.justification)}</dd>
          </dl>
        </section>
      )}

      <section className={styles.section}>
        <H className={styles.sectionTitle}>Audit trail</H>
        <ol className={styles.timeline}>
          {request.history.map((entry, index) => (
            <li key={`${entry.at}-${index}`} className={styles.event}>
              <span>
                <strong>{humanize(entry.event)}</strong> by {orEmpty(entry.actor)}
                <br />
                <span className={styles.muted}>{formatDateTime(entry.at)}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
