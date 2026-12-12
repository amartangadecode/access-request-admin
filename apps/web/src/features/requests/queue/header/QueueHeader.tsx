import type { RiskFlag } from '@ping/api-client/access-requests';
import { Chip } from '@ping/core/primitives/Chip';
import { KNOWN_RISK_FLAGS, riskFlagLabel, riskFlagTone } from '../../shared/mappers';
import type { QueueFilters } from '../table/queue.types';
import { PENDING_FILTERS } from '../table/config/queueConfig';
import { useQueueCounts } from './api';
import styles from './QueueHeader.module.css';

interface QueueHeaderProps {
  /** The queue's current filters, to mark the matching chip as pressed. */
  filters: QueueFilters;
  /** A chip was chosen: apply its filters (replacing the current ones). */
  onSelect: (filters: QueueFilters) => void;
}

/** True when exactly these filters are applied (nothing else, e.g. no search). */
const isView = (filters: QueueFilters, view: QueueFilters) => {
  const set = (f: QueueFilters) => Object.entries(f).filter(([, v]) => v !== undefined);
  const applied = new Map(set(filters));
  const wanted = set(view);
  return applied.size === wanted.length && wanted.every(([k, v]) => applied.get(k) === v);
};

const chipTone = (flag: RiskFlag) => {
  const tone = riskFlagTone(flag);
  return tone === 'danger' || tone === 'warning' ? tone : 'neutral';
};

/**
 * Page title and "the state of the queue at a glance": pending, and pending
 * by risk, as one-click views. Loads its own counts; each chip is the filter
 * it counts, reported through onSelect.
 */
export function QueueHeader({ filters, onSelect }: QueueHeaderProps) {
  const counts = useQueueCounts();
  return (
    <div className={styles.titleRow}>
      <h1 className={styles.title}>Access requests</h1>
      <div role="group" aria-label="Queue overview" className={styles.chips}>
        <Chip label="Pending" count={counts.pending} pressed={isView(filters, PENDING_FILTERS)} onClick={() => onSelect(PENDING_FILTERS)} />
        {KNOWN_RISK_FLAGS.map((flag) => {
          const view: QueueFilters = { ...PENDING_FILTERS, riskFlag: flag };
          return (
            <Chip
              key={flag}
              label={riskFlagLabel(flag)}
              count={counts.byFlag[flag]}
              tone={chipTone(flag)}
              pressed={isView(filters, view)}
              onClick={() => onSelect(view)}
            />
          );
        })}
      </div>
    </div>
  );
}
