import type { RowSelection } from '../../hooks/useSelection';

/**
 * The floating bar while rows are selected. Choosing Approve or Deny opens
 * the decision dialog with the selected requests.
 */
export interface BulkActionsProps {
  /** The queue's row selection: what to decide, and where failures go back to. */
  bulk: RowSelection;
}
