import type { AccessRequest, BulkResult, DecisionValue } from '@ping/api-client/access-requests';

export interface BulkResultsDialogProps {
  results: BulkResult[];
  decision: DecisionValue;
  /** The requests that were sent, to say what each result is about. */
  requests: AccessRequest[];
  onClose: () => void;
}
