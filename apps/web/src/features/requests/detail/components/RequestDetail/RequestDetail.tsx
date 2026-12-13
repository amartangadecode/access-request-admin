import { ERROR_CODE, isAccessRequestsError, type AccessRequest } from '@ping/api-client/access-requests';
import { LIST_STATUS } from '@ping/core/composite/QueryTable';
import { EMPTY, formatDate, formatDateTime, humanize, orEmpty } from '@ping/core/format';
import { Avatar } from '@ping/core/primitives/Avatar';
import { Badge } from '@ping/core/primitives/Badge';
import { Button } from '@ping/core/primitives/Button';
import { Spinner } from '@ping/core/primitives/Spinner';
import { useId, type ReactNode } from 'react';
import {
  historyEventLabel,
  priorityLabel,
  priorityTone,
  requestUrgency,
  riskFlagDescription,
  riskFlagLabel,
  riskFlagTone,
  statusLabel,
  statusTone,
  typeLabel,
  URGENCY_LABEL,
  URGENCY_TONE,
} from '../../../shared/mappers';
import type { RequestHandle } from '../../RequestDetailPage.types';
import { ActivityIcon, CalendarIcon, ClockIcon, ManagerIcon, NoteIcon, PersonIcon, PriorityIcon, ShieldIcon, StatusIcon } from './icons';
import styles from './RequestDetail.module.css';

/*
 * One request's detail, shared by the drawer and the full page:
 * - RequestContent: loading, error and not-found, then the detail
 * - layout "stacked" (drawer): everything in one column
 * - layout "split" (page): title and actions on top, narrative left, properties right
 * The parts below are private, so the two screens can't arrange them differently.
 */

type HeadingLevel = 1 | 2 | 3 | 4;
export type Layout = 'stacked' | 'split';

/** Focuses the page title when it mounts (a stable ref callback runs only on mount). */
const focusOnMount = (element: HTMLElement | null) => element?.focus();

/** One property row: decorative icon + label, then the value. */
function Prop({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <>
      <dt>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
        {label}
      </dt>
      <dd>{children}</dd>
    </>
  );
}

/** A narrative section: optional decorative icon, heading, content. */
function Section({
  title,
  icon,
  headingLevel,
  children,
}: {
  title: string;
  icon?: ReactNode;
  headingLevel: HeadingLevel;
  children: ReactNode;
}) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section className={styles.section}>
      <Heading className={styles.sectionTitle}>
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        {title}
      </Heading>
      {children}
    </section>
  );
}

/** What is being requested: eyebrow, the resource name as title, its context underneath. */
function Hero({ request, headingLevel, showId }: { request: AccessRequest; headingLevel: HeadingLevel; showId?: boolean }) {
  const Title = `h${headingLevel}` as const;
  const resourceContext = [request.resource.system, request.resource.type && humanize(request.resource.type)].filter(Boolean).join(' · ');
  const pageTitle = headingLevel === 1;
  return (
    <header>
      <p className={styles.eyebrow}>
        {typeLabel(request.type)} request
        {showId && (
          <>
            {' · '}
            <span className={styles.id}>{request.requestId}</span>
          </>
        )}
      </p>
      <Title
        className={`${styles.heroTitle} ${styles.title}`}
        tabIndex={pageTitle ? -1 : undefined}
        ref={pageTitle ? focusOnMount : undefined}
      >
        {orEmpty(request.resource.name)}
      </Title>
      <p className={styles.heroSub}>{resourceContext || EMPTY}</p>
    </header>
  );
}

/** Status, priority, dates, people and risk as an icon + label list. */
function Properties({ request }: { request: AccessRequest }) {
  const urgency = requestUrgency(request);
  const flags = request.riskFlags ?? [];
  return (
    <dl className={styles.props}>
      <Prop icon={<StatusIcon />} label="Status">
        <Badge tone={statusTone(request.status)}>{statusLabel(request.status)}</Badge>
      </Prop>
      <Prop icon={<PriorityIcon />} label="Priority">
        <Badge tone={priorityTone(request.priority)}>{priorityLabel(request.priority)}</Badge>
      </Prop>
      <Prop icon={<CalendarIcon />} label="Due date">
        <span>{formatDate(request.dueDate)}</span>
        {urgency && <Badge tone={URGENCY_TONE[urgency]}>{URGENCY_LABEL[urgency]}</Badge>}
      </Prop>
      <Prop icon={<ClockIcon />} label="Requested">
        {formatDateTime(request.requestedAt)}
      </Prop>
      <Prop icon={<PersonIcon />} label="Requester">
        <Avatar name={request.requester.name} size="sm" />
        <span>{orEmpty(request.requester.name)}</span>
        <span className={styles.muted}>{orEmpty(request.requester.department)}</span>
      </Prop>
      <Prop icon={<ManagerIcon />} label="Manager">
        {orEmpty(request.requester.manager)}
      </Prop>
      <Prop icon={<ShieldIcon />} label="Risk">
        {flags.length === 0 ? (
          <span className={styles.muted}>No risk flags</span>
        ) : (
          flags.map((flag) => (
            <Badge key={flag} tone={riskFlagTone(flag)}>
              {riskFlagLabel(flag)}
            </Badge>
          ))
        )}
      </Prop>
    </dl>
  );
}

/** The narrative: risk details, the requester's justification, the decision record and the activity feed. */
function Sections({ request, headingLevel }: { request: AccessRequest; headingLevel: HeadingLevel }) {
  const flags = request.riskFlags ?? [];
  return (
    <>
      {flags.length > 0 && (
        <Section title="Risk details" icon={<ShieldIcon />} headingLevel={headingLevel}>
          {request.sodConflict && (
            <div className={styles.sod}>
              Conflicts with <strong>{request.sodConflict.conflictsWith}</strong>. Policy: {request.sodConflict.policy}
            </div>
          )}
          <ul className={styles.flagHelp}>
            {flags.map((flag) => (
              <li key={flag}>
                <strong>{riskFlagLabel(flag)}:</strong> {riskFlagDescription(flag) ?? 'No description is available for this flag.'}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Justification" icon={<NoteIcon />} headingLevel={headingLevel}>
        {request.requesterJustification?.trim() ? (
          <p className={styles.note}>{request.requesterJustification}</p>
        ) : (
          <p className={`${styles.note} ${styles.noteEmpty}`}>No justification was given.</p>
        )}
      </Section>

      {request.decision && (
        <Section title="Decision" headingLevel={headingLevel}>
          <div className={styles.decision} data-tone={statusTone(request.decision.outcome)}>
            <p className={styles.decisionHead}>
              {statusLabel(request.decision.outcome)} by {orEmpty(request.decision.decidedBy)} ·{' '}
              {formatDateTime(request.decision.decidedAt)}
            </p>
            {request.decision.justification?.trim() && <p className={styles.quote}>{request.decision.justification}</p>}
          </div>
        </Section>
      )}

      <Section title="Activity" icon={<ActivityIcon />} headingLevel={headingLevel}>
        <ol className={styles.feed}>
          {request.history.map((entry, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: history entries have no id and the list is append-only, so the index is stable.
            <li key={`${entry.at}-${index}`} className={styles.event}>
              <Avatar name={entry.actor || '?'} size="sm" />
              <span>
                <strong>{orEmpty(entry.actor)}</strong> {historyEventLabel(entry.event, request.decision?.outcome)}
              </span>
              <time className={styles.eventTime} dateTime={entry.at}>
                {formatDateTime(entry.at)}
              </time>
            </li>
          ))}
        </ol>
      </Section>
    </>
  );
}

/** The detail in one column: the drawer. */
function StackedDetail({ request }: { request: AccessRequest }) {
  return (
    <div className={styles.detail}>
      <Hero request={request} headingLevel={3} />
      <Properties request={request} />
      <Sections request={request} headingLevel={4} />
    </div>
  );
}

/** The detail as a page: narrative left, properties right (properties first when narrow). */
function SplitDetail({ request }: { request: AccessRequest }) {
  const asideTitleId = useId();
  return (
    <div className={styles.layout}>
      <div className={styles.main}>
        <Sections request={request} headingLevel={2} />
      </div>
      <aside className={styles.aside} aria-labelledby={asideTitleId}>
        <h2 id={asideTitleId} className={styles.asideTitle}>
          Details
        </h2>
        <Properties request={request} />
      </aside>
    </div>
  );
}

/** Loading, or why the request couldn't be shown (with a retry when it might help). */
function RequestStatus({ request }: { request: RequestHandle }) {
  const { status, error } = request;
  const notFound = isAccessRequestsError(error) && error.code === ERROR_CODE.NOT_FOUND;
  if (status === LIST_STATUS.LOADING) {
    return (
      <div className={styles.loading}>
        <Spinner label="Loading request" showLabel labelPosition="below" size="lg" />
      </div>
    );
  }
  return (
    <div className={styles.center} role="alert">
      <p>{notFound ? 'This request does not exist.' : 'The request could not be loaded.'}</p>
      {!notFound && (
        <Button variant="primary" onClick={() => void request.refetch()}>
          Retry
        </Button>
      )}
    </div>
  );
}

interface RequestContentProps {
  request: RequestHandle;
  layout: Layout;
  /** Split layout: shown before the record loads, as the page title. */
  placeholderTitle?: string;
  /** Split layout: next to the title (e.g. Approve / Deny). */
  actions?: ReactNode;
}

/** A request's detail with its loading and error states, in the drawer's or the page's layout. */
export function RequestContent({ request, layout, placeholderTitle, actions }: RequestContentProps) {
  const { data, status } = request;
  const body = data ? (
    layout === 'split' ? (
      <SplitDetail request={data} />
    ) : (
      <StackedDetail request={data} />
    )
  ) : (
    <RequestStatus request={request} />
  );

  if (layout === 'stacked') {
    return (
      <div className={styles.root} aria-busy={status === LIST_STATUS.LOADING}>
        {body}
      </div>
    );
  }
  return (
    <div aria-busy={status === LIST_STATUS.LOADING}>
      {/* Title and actions stay in view while the narrative scrolls. */}
      <div className={styles.pageHeader}>
        {data ? (
          <Hero request={data} headingLevel={1} showId />
        ) : (
          <h1 tabIndex={-1} ref={focusOnMount} className={`${styles.title} ${styles.placeholderTitle}`}>
            {placeholderTitle}
          </h1>
        )}
        <div className={styles.actions}>{actions}</div>
      </div>
      {body}
    </div>
  );
}
