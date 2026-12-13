import type { QueueFilters } from '../../QueuePage.types';
import type { ChipProps } from '@ping/core/primitives/Chip';

export interface QueueHeaderProps {
  /** The queue's current filters, to mark the matching view as active. */
  filters: QueueFilters;
  /** A view was chosen: apply its filters (replacing the current ones). */
  onSelect: (filters: QueueFilters) => void;
}

export type ViewTone = NonNullable<ChipProps['tone']>;
