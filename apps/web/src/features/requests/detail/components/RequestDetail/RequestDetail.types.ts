import type { RequestHandle } from '../../RequestDetailPage.types';
import type { ReactNode } from 'react';

export type HeadingLevel = 1 | 2 | 3 | 4;

export type Layout = 'stacked' | 'split';

export interface RequestContentProps {
  request: RequestHandle;
  layout: Layout;
  /** Split layout: shown before the record loads, as the page title. */
  placeholderTitle?: string;
  /** Split layout: next to the title (e.g. Approve / Deny). */
  actions?: ReactNode;
}
