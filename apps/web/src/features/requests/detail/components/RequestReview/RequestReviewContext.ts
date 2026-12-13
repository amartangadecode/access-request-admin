import { createContext, useContext } from 'react';
import type { RequestReviewValue } from './RequestReview.types';

/* The context RequestReview shares with its parts (Details, Actions). */

export const RequestReviewContext = createContext<RequestReviewValue | null>(null);

export function useRequestReview(): RequestReviewValue {
  const value = useContext(RequestReviewContext);
  if (!value) throw new Error('RequestReview parts must be used inside <RequestReview>.');
  return value;
}
