import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { memoryStorage } from '../../../hooks/queryStorage';
import type { TableQuery } from '../../../hooks/tableQuery';
import { useServerList, type ListFetcher, type ServerList } from '../../../hooks/useServerList';
import { useTableQuery } from '../../../hooks/useTableQuery';
import type { FilterField } from '../../Filter/Filter.types';
import type { Column } from '../../Table/Table.types';
import { QueryTable } from './QueryTable';
import type { QueryTableLabels, QueryTableProps } from './QueryTable.types';

interface Row {
  id: string;
  name: string;
}

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name, sortable: true },
  { id: 'id', header: 'ID', cell: (r) => r.id },
];

const filters: FilterField[] = [
  {
    kind: 'select',
    id: 'state',
    label: 'State',
    options: [
      { value: '', label: 'All' },
      { value: 'OPEN', label: 'Open' },
    ],
  },
];

const labels: QueryTableLabels = {
  filter: 'Filter items',
  resetFilters: 'Clear filters',
  loading: 'Loading items',
  results: (n) => `${n} results`,
  emptyTitle: 'Nothing matches',
  errorTitle: 'Could not load',
  retry: 'Retry',
  pagination: {
    nav: 'Pagination',
    first: 'First page',
    previous: 'Previous page',
    next: 'Next page',
    last: 'Last page',
    pageSize: 'Rows per page',
    range: (from, to, total) => `${from}–${to} of ${total}`,
  },
};

const query: TableQuery = { filters: {}, sort: { columnId: 'name', direction: 'asc' }, page: 2, pageSize: 2 };
const rows: Row[] = [
  { id: 'a', name: 'Alpha' },
  { id: 'b', name: 'Beta' },
];

const list = (overrides: Partial<ServerList<Row>> = {}): ServerList<Row> => ({
  data: { rows, total: 6 },
  status: 'success',
  error: undefined,
  refetch: vi.fn(),
  ...overrides,
});

function setup(props: Partial<QueryTableProps<Row>> = {}) {
  const onQueryChange = vi.fn();
  const user = userEvent.setup();
  const view = render(
    <QueryTable
      caption="Items"
      columns={columns}
      getRowId={(r) => r.id}
      filters={filters}
      query={query}
      onQueryChange={onQueryChange}
      list={list()}
      pageSizeOptions={[2, 10]}
      labels={labels}
      {...props}
    />,
  );
  return { user, onQueryChange, view };
}

const bodyRows = () => within(screen.getAllByRole('rowgroup')[1]!).queryAllByRole('row');

describe('QueryTable', () => {
  describe('query changes', () => {
    it('a filter change emits the new filters on page 1', async () => {
      const { user, onQueryChange } = setup();
      await user.selectOptions(screen.getByRole('combobox', { name: 'State' }), 'Open');
      expect(onQueryChange).toHaveBeenCalledWith({ ...query, filters: { state: 'OPEN' }, page: 1 });
    });

    it('a sort click emits the new sort on page 1', async () => {
      const { user, onQueryChange } = setup();
      await user.click(screen.getByRole('button', { name: 'Name' }));
      expect(onQueryChange).toHaveBeenCalledWith({ ...query, sort: { columnId: 'name', direction: 'desc' }, page: 1 });
    });

    it('paging keeps filters and sort', async () => {
      const { user, onQueryChange } = setup({ query: { ...query, filters: { state: 'OPEN' } } });
      await user.click(screen.getByRole('button', { name: 'Next page' }));
      expect(onQueryChange).toHaveBeenCalledWith({ ...query, filters: { state: 'OPEN' }, page: 3 });
    });

    it('a page-size change emits the size on page 1', async () => {
      const { user, onQueryChange } = setup();
      await user.selectOptions(screen.getByRole('combobox', { name: 'Rows per page' }), '10');
      expect(onQueryChange).toHaveBeenCalledWith({ ...query, pageSize: 10, page: 1 });
    });
  });

  describe('first load', () => {
    it('shows placeholder rows in the real columns, marked busy, with no data rows', () => {
      setup({ list: list({ data: undefined, status: 'loading' }), skeletonRows: 3 });
      expect(screen.getAllByRole('columnheader').map((h) => h.textContent)).toEqual(['Name', 'ID']);
      expect(bodyRows()).toHaveLength(3);
      expect(screen.queryByText('Alpha')).not.toBeInTheDocument();
      expect(screen.getByRole('table').closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true');
    });

    it('disables pagination until data arrives', () => {
      setup({ list: list({ data: undefined, status: 'loading' }) });
      expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    });
  });

  describe('loading the next page', () => {
    it('keeps the previous rows visible and marks the region busy', () => {
      setup({ list: list({ status: 'loading' }) });
      expect(screen.getByText('Alpha')).toBeInTheDocument();
      expect(screen.getByRole('table').closest('[aria-busy]')).toHaveAttribute('aria-busy', 'true');
      expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled();
    });
  });

  describe('success', () => {
    it('renders the rows and the result count', () => {
      setup();
      expect(bodyRows()).toHaveLength(2);
      expect(screen.getByRole('table').closest('[aria-busy]')).toHaveAttribute('aria-busy', 'false');
      expect(screen.getByText('3–4 of 6')).toBeInTheDocument();
    });

    it('announces the result count in a live region', () => {
      setup();
      const statuses = screen.getAllByRole('status');
      expect(statuses.some((s) => s.textContent === '6 results')).toBe(true);
    });
  });

  describe('empty', () => {
    it('shows the empty state, with a clear-filters action only when filters are set', async () => {
      const empty = list({ data: { rows: [], total: 0 } });
      const { view } = setup({ list: empty, query: { ...query, page: 1 } });
      expect(screen.getByText('Nothing matches')).toBeInTheDocument();
      expect(within(screen.getByText('Nothing matches').parentElement!).queryByRole('button')).not.toBeInTheDocument();
      view.unmount();

      const { user, onQueryChange } = setup({ list: empty, query: { ...query, page: 1, filters: { state: 'OPEN' } } });
      await user.click(within(screen.getByText('Nothing matches').parentElement!).getByRole('button', { name: 'Clear filters' }));
      expect(onQueryChange).toHaveBeenCalledWith({ ...query, filters: {}, page: 1 });
    });

    it('jumps to the last page when the current page no longer exists', () => {
      const { onQueryChange } = setup({ query: { ...query, page: 4 }, list: list({ data: { rows: [], total: 5 } }) });
      expect(onQueryChange).toHaveBeenCalledWith({ ...query, page: 3 });
    });
  });

  describe('error', () => {
    it('shows an alert with a retry that refetches', async () => {
      const refetch = vi.fn();
      const { user } = setup({ list: list({ status: 'error', data: undefined, refetch }) });
      expect(screen.getByRole('alert')).toHaveTextContent('Could not load');
      await user.click(screen.getByRole('button', { name: 'Retry' }));
      expect(refetch).toHaveBeenCalledTimes(1);
    });

    it('keeps the filters usable so the user can change the query', () => {
      setup({ list: list({ status: 'error', data: undefined }) });
      expect(screen.getByRole('combobox', { name: 'State' })).toBeEnabled();
    });
  });

  it('has no axe violations in success, loading and error states', async () => {
    const { view } = setup();
    await expectNoA11yViolations(view.container);
    view.rerender(
      <QueryTable caption="Items" columns={columns} getRowId={(r) => r.id} query={query} onQueryChange={() => {}} list={list({ data: undefined, status: 'loading' })} labels={labels} />,
    );
    await expectNoA11yViolations(view.container);
    view.rerender(
      <QueryTable caption="Items" columns={columns} getRowId={(r) => r.id} query={query} onQueryChange={() => {}} list={list({ status: 'error', data: undefined })} labels={labels} />,
    );
    await expectNoA11yViolations(view.container);
  });

  describe('with useTableQuery + useServerList', () => {
    it('a filter change updates the URL state and fetches page 1 with that filter', async () => {
      const fetcher = vi.fn<ListFetcher<Row>>(async (q) => ({ rows: q.filters.state ? [rows[0]!] : rows, total: q.filters.state ? 1 : 2 }));
      const storage = memoryStorage('page=1');
      function Screen() {
        const [s] = useState(() => storage);
        const [q, setQ] = useTableQuery({
          storage: s,
          defaults: { filters: {}, sort: { columnId: 'name', direction: 'asc' }, page: 1, pageSize: 10 },
          filterKeys: ['state'],
          filterValues: { state: ['OPEN'] },
          sortKeys: ['name'],
          pageSizeOptions: [10],
        });
        const l = useServerList(q, fetcher);
        return <QueryTable caption="Items" columns={columns} getRowId={(r) => r.id} filters={filters} query={q} onQueryChange={setQ} list={l} labels={labels} />;
      }
      const user = userEvent.setup();
      render(<Screen />);
      expect(await screen.findByText('Beta')).toBeInTheDocument();
      await user.selectOptions(screen.getByRole('combobox', { name: 'State' }), 'Open');
      await act(async () => {});
      expect(storage.get()).toBe('state=OPEN');
      expect(fetcher).toHaveBeenLastCalledWith(expect.objectContaining({ filters: { state: 'OPEN' }, page: 1 }), expect.any(AbortSignal));
      expect(screen.queryByText('Beta')).not.toBeInTheDocument();
    });
  });
});
