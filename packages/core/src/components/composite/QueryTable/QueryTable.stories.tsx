import type { Meta, StoryObj } from '@storybook/react-vite';
import { useEffect, useState } from 'react';
import type { FilterField } from '../Filter/Filter.types';
import type { Column } from '../../primitives/Table/Table.types';
import { QueryTable } from './QueryTable';
import type { ListResult, ListState, QueryTableChange, QueryTableLabels, QueryTableState } from './QueryTable.types';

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

type Fetcher = (state: QueryTableState, signal: AbortSignal) => Promise<ListResult<Resource>>;

/**
 * Story-only data loading. Core has no data library; the app maps its own
 * (TanStack Query) result onto ListState. This mimics that: cancel on change,
 * keep previous rows while loading.
 */
function useDemoList(query: QueryTableState, fetcher: Fetcher): ListState<Resource> {
  const [state, setState] = useState<Omit<ListState<Resource>, 'refetch'>>({ data: undefined, status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(query);
  // biome-ignore lint/correctness/useExhaustiveDependencies: story helper: `key` stands for the query, `attempt` forces a retry.
  useEffect(() => {
    const controller = new AbortController();
    setState((s) => ({ data: s.data, status: 'loading' }));
    fetcher(query, controller.signal).then(
      (data) => !controller.signal.aborted && setState({ data, status: 'success' }),
      (error: unknown) => !controller.signal.aborted && setState((s) => ({ data: s.data, status: 'error', error })),
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refetch by query value, not identity
  }, [key, attempt]);
  return { ...state, refetch: () => setAttempt((n) => n + 1) };
}

function fakeServer(delayMs: number): Fetcher {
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

const initialState: QueryTableState = { filters: {}, sort: { columnId: 'updatedAt', direction: 'desc' }, page: 1, pageSize: 10 };

/** The app's rule, played by the story: anything but paging goes back to page 1. */
function applyChange(state: QueryTableState, change: QueryTableChange): QueryTableState {
  if (change.type === 'page') return { ...state, page: change.page };
  const next = { ...state, page: 1 };
  if (change.type === 'filters') return { ...next, filters: change.filters };
  if (change.type === 'sort') return { ...next, sort: change.sort };
  return { ...next, pageSize: change.pageSize };
}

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

function Demo({ fetcher, initial = initialState }: { fetcher: Fetcher; initial?: QueryTableState }) {
  // In the app, state lives in the URL; here it lives in component state.
  const [state, setState] = useState(initial);
  const list = useDemoList(state, fetcher);
  return (
    <QueryTable
      caption="Resources"
      hideCaption
      columns={columns}
      getRowId={(r) => r.id}
      filters={filters}
      state={state}
      onChange={(change) => setState((s) => applyChange(s, change))}
      list={list}
      pageSizeOptions={PAGE_SIZES}
      labels={labels}
    />
  );
}

const never: Fetcher = () => new Promise(() => {});
const failing: Fetcher = () => Promise.reject(new Error('Network down'));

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
export const Empty: Story = { render: () => <Demo fetcher={fakeServer(200)} initial={{ ...initialState, filters: { search: 'zzz' } }} /> };
