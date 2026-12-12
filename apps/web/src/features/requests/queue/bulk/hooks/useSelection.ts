import { isDecidable } from '@ping/access-requests-policy';
import type { AccessRequest } from '@ping/api-client/access-requests';
import type { ListResult } from '@ping/core/composite/QueryTable';
import { useMemo, useState } from 'react';

const NONE: ReadonlySet<string> = new Set();

/**
 * Which queue rows are selected for a bulk decision. The selection belongs to
 * one view: when filters, sort or page change it starts empty, so nothing
 * off-screen is acted on. Only rows on the page that are still pending count,
 * so a row decided meanwhile (here or by someone else) drops out by itself.
 */
export function useSelection(data: ListResult<AccessRequest> | undefined, viewKey: string) {
  const [selection, setSelection] = useState({ viewKey, ids: NONE });
  // A different view: reset during render (no effect, no flash of the old selection).
  if (selection.viewKey !== viewKey) setSelection({ viewKey, ids: NONE });
  const ids = selection.viewKey === viewKey ? selection.ids : NONE;

  const selectedRows = useMemo(() => (data?.rows ?? []).filter((r) => ids.has(r.requestId) && isDecidable(r)), [data, ids]);
  const selectedIds = useMemo(() => new Set(selectedRows.map((r) => r.requestId)), [selectedRows]);

  return {
    selectedIds,
    selectedRows,
    select: (next: ReadonlySet<string>) => setSelection({ viewKey, ids: next }),
    clear: () => setSelection({ viewKey, ids: NONE }),
    isSelectable: isDecidable,
  };
}

export type RowSelection = ReturnType<typeof useSelection>;
