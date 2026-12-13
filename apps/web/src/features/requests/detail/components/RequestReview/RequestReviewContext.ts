import type { DecisionValue } from '@ping/api-client/access-requests';
import { createContext, useContext } from 'react';
import type { RequestHandle } from '../../RequestDetailPage.types';

/* What RequestReview shares with its parts (Details, Actions). */

interface RequestReviewValue {
  request: RequestHandle;
  /** Opens the decision dialog for this request. */
  startDecision: (decision: DecisionValue) => void;
  /** The last confirmed decision, for screen readers ("ar-1 approved."). */
  announcement: string;
}

export const RequestReviewContext = createContext<RequestReviewValue | null>(null);

export function useRequestReview(): RequestReviewValue {
  const value = useContext(RequestReviewContext);
  if (!value) throw new Error('RequestReview parts must be used inside <RequestReview>.');
  return value;
}
