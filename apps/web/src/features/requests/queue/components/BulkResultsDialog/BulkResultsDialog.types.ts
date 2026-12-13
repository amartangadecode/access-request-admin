import type { BulkResult, DecisionValue } from '@ping/api-client/access-requests';

export interface BulkResultsDialogProps {
  results: BulkResult[];
  decision: DecisionValue;
  onClose: () => void;
}
