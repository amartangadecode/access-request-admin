import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { memoryStorage } from '../../../hooks/queryStorage';
import type { TableQueryConfig } from '../../../hooks/tableQuery';
import { useServerList, type ListFetcher } from '../../../hooks/useServerList';
import { useTableQuery } from '../../../hooks/useTableQuery';
import type { FilterField } from '../../Filter/Filter.types';
import type { Column } from '../../Table/Table.types';
import { QueryTable } from './QueryTable';
import type { QueryTableLabels } from './QueryTable.types';

// A generic dataset and fake server: core must not know any domain.
interface Resource {
  id: string;
  name: string;
  owner: string;
  state: 'OPEN' | 'CLOSED';
  updatedAt: string;
}

const OWNERS = ['Finance IT', 'HR Systems', 'Platform', 'Analytics', 'Security'];
const NAMES = ['Payroll Export', 'Payment Initiation', 'Prod DB Admin', 'Warehouse Reader', 'Vault Operator', 'CRM Admin'];
const resources: Resource[] = Array.from({ length: 63 }, (_, i) => ({
  id: `res-${String(i + 1).padStart(3, '0')}`,
  name: `${NAMES[i % NAMES.length]} ${Math.floor(i / NAMES.length) + 1}`,
  owner: OWNERS[i % OWNERS.length]!,
  state: i % 3 === 0 ? 'CLOSED' : 'OPEN',
  updatedAt: new Date(Date.UTC(2026, 8, 1 + (i % 28), 9 + (i % 8))).toISOString().slice(0, 10),
}));

function fakeServer(delayMs: number): ListFetcher<Resource> {
  return (query, signal) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        const search = query.filters.search?.toLowerCase();
        const matches = resources
          .filter((r) => !query.filters.state || r.state === query.filters.state)
          .filter((r) => !search || r.name.toLowerCase().includes(search) || r.id.includes(search))
          .sort((a, b) => {
            const key = query.sort.columnId as keyof Resource;
            return a[key].localeCompare(b[key]) * (query.sort.direction === 'asc' ? 1 : -1);
          });
        const start = (query.page - 1) * query.pageSize;
        resolve({ rows: matches.slice(start, start + query.pageSize), total: matches.length });
      }, delayMs);
      signal.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });
}

const columns: Column<Resource>[] = [
  { id: 'id', header: 'ID', cell: (r) => r.id, width: '8rem' },
  { id: 'name', header: 'Name', cell: (r) => r.name, sortable: true },
  { id: 'owner', header: 'Owner', cell: (r) => r.owner, sortable: true },
  { id: 'state', header: 'State', cell: (r) => (r.state === 'OPEN' ? 'Open' : 'Closed') },
  { id: 'updatedAt', header: 'Updated', cell: (r) => r.updatedAt, sortable: true, firstSortDirection: 'desc', align: 'end' },
];

const filters: FilterField[] = [
  { kind: 'search', id: 'search', label: 'Search', hideLabel: true, placeholder: 'Name or ID' },
  {
    kind: 'select',
    id: 'state',
    label: 'State',
    options: [
      { value: '', label: 'All states' },
      { value: 'OPEN', label: 'Open' },
      { value: 'CLOSED', label: 'Closed' },
    ],
  },
];

const PAGE_SIZES = [10, 25, 50];

const config: TableQueryConfig = {
  defaults: { filters: {}, sort: { columnId: 'updatedAt', direction: 'desc' }, page: 1, pageSize: 10 },
  filterKeys: ['search', 'state'],
  filterValues: { state: ['OPEN', 'CLOSED'] },
  sortKeys: ['name', 'owner', 'updatedAt'],
  pageSizeOptions: PAGE_SIZES,
};

const labels: QueryTableLabels = {
  filter: 'Filter resources',
  resetFilters: 'Clear filters',
  loading: 'Loading resources',
  results: (total) => `${total} ${total === 1 ? 'result' : 'results'}`,
  emptyTitle: 'No resources match these filters',
  emptyDescription: 'Try a different search or clear the filters.',
  errorTitle: 'Resources could not be loaded',
  errorDescription: 'Check your connection and try again.',
  retry: 'Retry',
  pagination: {
    nav: 'Pagination',
    first: 'First page',
    previous: 'Previous page',
    next: 'Next page',
    last: 'Last page',
    pageSize: 'Rows per page',
    range: (from, to, total) => (total === 0 ? 'No results' : `${from}–${to} of ${total}`),
  },
};

function Demo({ fetcher, initial = '' }: { fetcher: ListFetcher<Resource>; initial?: string }) {
  // Memory storage in Storybook; the app passes urlStorage() instead.
  const [storage] = useState(() => memoryStorage(initial));
  const [query, setQuery] = useTableQuery({ ...config, storage });
  const list = useServerList<Resource>(query, fetcher);
  return (
    <QueryTable
      caption="Resources"
      hideCaption
      columns={columns}
      getRowId={(r) => r.id}
      filters={filters}
      query={query}
      onQueryChange={setQuery}
      list={list}
      pageSizeOptions={PAGE_SIZES}
      labels={labels}
    />
  );
}

const never: ListFetcher<Resource> = () => new Promise(() => {});
const failing: ListFetcher<Resource> = () => Promise.reject(new Error('Network down'));

const meta = {
  title: 'Composite/QueryTable',
  parameters: { layout: 'padded' },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

/** 600 ms fake latency: watch rows dim while the next page loads, and nothing shift. */
export const Interactive: Story = { render: () => <Demo fetcher={fakeServer(600)} /> };
export const InitialLoading: Story = { render: () => <Demo fetcher={never} /> };
export const ErrorState: Story = { render: () => <Demo fetcher={failing} /> };
export const Empty: Story = { render: () => <Demo fetcher={fakeServer(200)} initial="search=zzz" /> };

