import type { RiskFlag } from '@ping/api-client/access-requests';
import { Chip, type ChipProps } from '@ping/core/primitives/Chip';
import { useId } from 'react';
import { KNOWN_RISK_FLAGS, riskFlagLabel, riskFlagTone } from '../../../shared/mappers';
import { PENDING_FILTERS } from '../../config/queueConfig';
import type { QueueFilters } from '../../QueuePage.types';
import styles from './QueueHeader.module.css';

interface QueueHeaderProps {
  /** The queue's current filters, to mark the matching view as active. */
  filters: QueueFilters;
  /** A view was chosen: apply its filters (replacing the current ones). */
  onSelect: (filters: QueueFilters) => void;
}

/** True when exactly these filters are applied (nothing else, e.g. no search). */
const isView = (filters: QueueFilters, view: QueueFilters) => {
  const set = (f: QueueFilters) => Object.entries(f).filter(([, v]) => v !== undefined);
  const applied = new Map(set(filters));
  const wanted = set(view);
  return applied.size === wanted.length && wanted.every(([k, v]) => applied.get(k) === v);
};

type ViewTone = NonNullable<ChipProps['tone']>;

const chipTone = (flag: RiskFlag): ViewTone => {
  const tone = riskFlagTone(flag);
  return tone === 'danger' || tone === 'warning' ? tone : 'neutral';
};

/** The triage views: all pending requests, then pending by risk. */
const VIEWS: { id: string; label: string; filters: QueueFilters; tone: ViewTone }[] = [
  { id: 'pending', label: 'All pending', filters: PENDING_FILTERS, tone: 'neutral' },
  ...KNOWN_RISK_FLAGS.map((flag) => ({
    id: flag,
    label: riskFlagLabel(flag),
    filters: { ...PENDING_FILTERS, riskFlag: flag },
    tone: chipTone(flag),
  })),
];

/**
 * Page title and one-click triage views. Each view is a saved filter; the
 * number of requests it matches shows in the results count, which comes with
 * the rows, so the two can never disagree. (Counts per view would need them
 * from the same response as the page, e.g. facets on the list endpoint.)
 */
export function QueueHeader({ filters, onSelect }: QueueHeaderProps) {
  const labelId = useId();
  return (
    <div className={styles.titleRow}>
      <h1 className={styles.title}>Access requests</h1>
      {/* biome-ignore lint/a11y/useSemanticElements: a set of toggle buttons, not form fields, so a group rather than a fieldset. */}
      <div role="group" aria-labelledby={labelId} className={styles.views}>
        <span id={labelId} className={styles.viewsLabel}>
          Quick views
        </span>
        {VIEWS.map((view) => (
          <Chip
            key={view.id}
            label={view.label}
            tone={view.tone}
            pressed={isView(filters, view.filters)}
            onClick={() => onSelect(view.filters)}
          />
        ))}
      </div>
    </div>
  );
}
