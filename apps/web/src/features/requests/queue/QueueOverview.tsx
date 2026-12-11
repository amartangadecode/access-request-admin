import { Chip } from '@ara/core/Chip';
import type { FilterValues } from '@ara/core/Filter';
import { KNOWN_RISK_FLAGS, type RiskFlag } from '@ara/contracts/access-requests';
import { riskFlagLabel, riskFlagTone } from '../labels';
import styles from './queue.module.css';
import type { QueueOverview as Counts } from './useQueueOverview';

interface QueueOverviewProps {
  counts: Counts;
  /** Currently applied filters, to mark the matching chip as active. */
  filters: FilterValues;
  /** Applies a chip's filters (replacing the current ones). */
  onSelect: (filters: FilterValues) => void;
}

/** True when exactly these filters are applied (nothing else, e.g. no search). */
const isView = (filters: FilterValues, view: FilterValues) => {
  const set = (f: FilterValues) => Object.entries(f).filter(([, v]) => v !== undefined);
  const applied = set(filters);
  const wanted = set(view);
  return applied.length === wanted.length && wanted.every(([k, v]) => filters[k] === v);
};

const tone = (flag: RiskFlag) => {
  const t = riskFlagTone(flag);
  return t === 'danger' || t === 'warning' ? t : 'neutral';
};

/**
 * "The state of the queue at a glance", as one-click views: all pending, and
 * pending by risk. Each chip is the filter it counts.
 */
export function QueueOverview({ counts, filters, onSelect }: QueueOverviewProps) {
  const pendingView: FilterValues = { status: 'PENDING' };
  return (
    <div role="group" aria-label="Queue overview" className={styles.overview}>
      <Chip label="Pending" count={counts.pending} pressed={isView(filters, pendingView)} onClick={() => onSelect(pendingView)} />
      {KNOWN_RISK_FLAGS.map((flag) => {
        const view: FilterValues = { status: 'PENDING', riskFlag: flag };
        return (
          <Chip
            key={flag}
            label={riskFlagLabel(flag)}
            count={counts.byFlag[flag]}
            tone={tone(flag)}
            pressed={isView(filters, view)}
            onClick={() => onSelect(view)}
          />
        );
      })}
    </div>
  );
}
