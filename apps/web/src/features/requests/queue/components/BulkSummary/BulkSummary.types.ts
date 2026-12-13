import type { BulkResult, DecisionValue } from '@ping/api-client/access-requests';

export interface BulkSummaryProps {
  results: BulkResult[];
  decision: DecisionValue;
}
