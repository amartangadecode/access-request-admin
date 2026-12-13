import { Badge } from '@ping/core/primitives/Badge';
import { riskFlagLabel, riskFlagTone } from '../../mappers';
import type { RiskBadgesProps } from './RiskBadges.types';
import styles from './RiskBadges.module.css';

/** A request's risk flags as badges: the one way risk is drawn, so colors match everywhere. */
export function RiskBadges({ flags, empty }: RiskBadgesProps) {
  if (!flags?.length) return <>{empty}</>;
  return (
    <span className={styles.badges}>
      {flags.map((flag) => (
        <Badge key={flag} tone={riskFlagTone(flag)}>
          {riskFlagLabel(flag)}
        </Badge>
      ))}
    </span>
  );
}
