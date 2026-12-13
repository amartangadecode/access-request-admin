import type { Queue } from '../../hooks/useQueue';
import type { RequestDrawer } from '../../hooks/useRequestDrawer';

export interface QueueTableProps {
  queue: Queue;
  drawer: RequestDrawer;
}
