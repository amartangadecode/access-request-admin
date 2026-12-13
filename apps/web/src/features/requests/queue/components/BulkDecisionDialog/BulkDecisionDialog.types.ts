import type { AccessRequest, BulkResult, DecisionValue } from '@ping/api-client/access-requests';

export interface BulkDecisionDialogProps {
  /** The selected requests, with the versions currently shown in the queue. */
  requests: AccessRequest[];
  decision: DecisionValue;
  onClose: () => void;
  /** The server answered with per-item results. */
  onResults: (results: BulkResult[]) => void;
}
