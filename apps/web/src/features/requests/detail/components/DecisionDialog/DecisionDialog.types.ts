import type { AccessRequest, DecisionValue } from '@ping/api-client/access-requests';

export interface DecisionDialogProps {
  /** The latest known record; after a conflict refresh this carries the new version. */
  request: AccessRequest;
  decision: DecisionValue;
  onClose: () => void;
  /** Called after the server accepted the decision (the cache is already updated). */
  onDecided: (updated: AccessRequest) => void;
  /** Refetches the record; resolves with it (or undefined if that failed). */
  refresh: () => Promise<AccessRequest | undefined>;
}
