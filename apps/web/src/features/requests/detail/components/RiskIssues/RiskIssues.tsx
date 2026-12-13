import { Badge } from '@ping/core/primitives/Badge';
import { useId } from 'react';
import { riskFlagDescription, riskFlagLabel, riskFlagTone } from '../../../shared/mappers';
import type { RiskIssuesProps } from './RiskIssues.types';
import styles from './RiskIssues.module.css';

/** What the reviewer is accepting: each risk flag with its explanation, and the SoD conflict when there is one. */
export function RiskIssues({ request }: RiskIssuesProps) {
  const headingId = useId();
  const flags = request.riskFlags ?? [];
  if (flags.length === 0) return null;
  return (
    <section className={styles.issues} aria-labelledby={headingId}>
      <h3 id={headingId} className={styles.heading}>
        Risk ({flags.length})
      </h3>
      <ul className={styles.list}>
        {flags.map((flag) => (
          <li key={flag} className={styles.item}>
            <Badge tone={riskFlagTone(flag)}>{riskFlagLabel(flag)}</Badge>
            <span>{riskFlagDescription(flag) ?? 'No description is available for this flag.'}</span>
          </li>
        ))}
      </ul>
      {request.sodConflict && (
        <p className={styles.sod}>
          Conflicts with <strong>{request.sodConflict.conflictsWith}</strong>. Policy: {request.sodConflict.policy}
        </p>
      )}
    </section>
  );
}
