import { isDecidable } from '@ping/access-requests-policy';
import type { AccessRequest } from '@ping/api-client/access-requests';
import type { ListResult } from '@ping/core/composite/QueryTable';
import { useEffect, useState } from 'react';

/**
 * Which queue rows are selected for a bulk decision. Only pending rows can be
 * selected. The selection belongs to the view: it clears when filters, sort or
 * page change, so nothing off-screen is acted on, and rows that are no longer
 * pending drop out when fresh data arrives.
 */
export function useSelection(data: ListResult<AccessRequest> | undefined, viewKey: string) {
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => setSelectedIds(new Set()), [viewKey]);

  useEffect(() => {
    const rows = data?.rows ?? [];
    setSelectedIds((prev) => new Set([...prev].filter((id) => rows.some((r) => r.requestId === id && isDecidable(r)))));
  }, [data]);

  return {
    selectedIds,
    selectedRows: (data?.rows ?? []).filter((r) => selectedIds.has(r.requestId)),
    select: setSelectedIds,
    clear: () => setSelectedIds(new Set()),
    isSelectable: isDecidable,
  };
}

export type RowSelection = ReturnType<typeof useSelection>;
