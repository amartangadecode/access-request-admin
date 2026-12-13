import type { DecisionValue } from '@ping/api-client/access-requests';
import type { ReactNode } from 'react';
import type { RequestHandle } from '../../RequestDetailPage.types';
import type { Layout } from '../RequestDetail';

export interface RequestReviewProps {
  requestId: string;
  /** The screen's shell, with RequestReview.Details and RequestReview.Actions placed where it needs them. */
  children: ReactNode;
}

export interface DetailsProps {
  layout: Layout;
  /** Split layout: shown as the page title before the record loads. */
  placeholderTitle?: string;
  /** Split layout: next to the title, e.g. <RequestReview.Actions />. */
  actions?: ReactNode;
}

/** What RequestReview shares with its parts. */
export interface RequestReviewValue {
  request: RequestHandle;
  /** Opens the decision dialog for this request. */
  startDecision: (decision: DecisionValue) => void;
  /** The last confirmed decision, for screen readers ("ar-1 approved."). */
  announcement: string;
}
