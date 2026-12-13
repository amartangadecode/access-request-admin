import { orEmpty } from '@ping/core/format';
import { RiskBadges } from '../RiskBadges';
import type { RequestBriefProps } from './RequestBrief.types';
import styles from './RequestBrief.module.css';

/** One request in a line: ID, what is requested and by whom, and its risk flags. */
export function RequestBrief({ request }: RequestBriefProps) {
  return (
    <span className={styles.brief}>
      <span className={styles.id}>{request.requestId}</span>
      <span className={styles.what}>
        {orEmpty(request.resource.name)}
        <span className={styles.muted}> · {orEmpty(request.requester.name)}</span>
      </span>
      <RiskBadges flags={request.riskFlags} empty={null} />
    </span>
  );
}
