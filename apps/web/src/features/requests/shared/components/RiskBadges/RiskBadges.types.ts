import type { ReactNode } from 'react';

export interface RiskBadgesProps {
  flags: readonly string[] | undefined;
  /** Shown when there are no flags, e.g. "—" in a table or "No risk flags" in the detail. */
  empty: ReactNode;
}
