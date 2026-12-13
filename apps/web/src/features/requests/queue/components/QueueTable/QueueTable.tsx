import { QueryTable } from '@ping/core/composite/QueryTable';
import { useMemo } from 'react';
import { useBulkRowStatus } from '../../api';
import { queueColumns } from '../../config/queueColumns';
import { PAGE_SIZES, queueFilters, queueLabels } from '../../config/queueConfig';
import type { Queue } from '../../hooks/useQueue';
import type { RequestDrawer } from '../../hooks/useRequestDrawer';

interface QueueTableProps {
  queue: Queue;
  drawer: RequestDrawer;
}

/** The queue's QueryTable: columns, filters, copy and selection, wired to the queue and the drawer. */
export function QueueTable({ queue, drawer }: QueueTableProps) {
  const { filter, data, selection } = queue;
  const overrides = useBulkRowStatus();
  const columns = useMemo(
    () =>
      queueColumns({
        // Plain click opens the drawer; the href (new tab, copy link) is the full page.
        hrefFor: (id) => `/requests/${encodeURIComponent(id)}`,
        onOpen: drawer.open,
        statusOverride: (id) => overrides.get(id),
      }),
    [drawer.open, overrides],
  );

  return (
    <QueryTable
      caption="Access requests"
      hideCaption
      columns={columns}
      getRowId={(r) => r.requestId}
      filters={queueFilters}
      state={filter.query}
      onChange={filter.change}
      list={data}
      pageSizeOptions={PAGE_SIZES}
      labels={queueLabels}
      activeRowId={drawer.selected}
      density="compact"
      onRowClick={(row) => drawer.open(row.requestId)}
      selection={{
        selectedIds: selection.selectedIds,
        onChange: selection.select,
        // A row whose decision is under way or just made can't be picked again.
        isSelectable: (row) => selection.isSelectable(row) && !overrides.has(row.requestId),
        rowLabel: (r) => `Select ${r.requestId}`,
        allLabel: 'Select all pending requests on this page',
      }}
    />
  );
}
