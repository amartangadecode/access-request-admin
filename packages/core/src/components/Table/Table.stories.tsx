import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';
import { Table } from './Table';
import type { Column, SortState, TableProps } from './Table.types';

// Deliberately not an access request: core must work for any row shape.
interface Row {
  id: string;
  name: string;
  owner: string;
  notes: string;
  updatedAt: string;
}

const rows: Row[] = [
  { id: 'r-1', name: 'Payroll Export', owner: 'HR Systems', notes: 'Quarterly review done.', updatedAt: '2026-09-14' },
  { id: 'r-2', name: 'Payment Initiation', owner: 'Finance IT', notes: 'Pending owner sign-off.', updatedAt: '2026-09-19' },
  { id: 'r-3', name: 'Prod DB Admin', owner: 'Platform', notes: 'Break-glass only.', updatedAt: '2026-09-21' },
];

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name, width: '14rem', sortable: true },
  { id: 'owner', header: 'Owner', cell: (r) => r.owner, sortable: true },
  { id: 'notes', header: 'Notes', cell: (r) => r.notes },
  { id: 'updatedAt', header: 'Updated', cell: (r) => r.updatedAt, align: 'end', sortable: true, firstSortDirection: 'desc' },
];

// The story plays the caller: it owns the sort and orders the rows. In the
// app the caller would refetch from the server instead.
function Sortable(props: TableProps<Row>) {
  const [sort, setSort] = useState<SortState | undefined>(props.sort);
  const key = sort?.columnId as keyof Row | undefined;
  const sorted = key
    ? [...props.rows].sort((a, b) => a[key].localeCompare(b[key]) * (sort?.direction === 'desc' ? -1 : 1))
    : props.rows;
  return (
    <Table
      {...props}
      rows={sorted}
      sort={sort}
      onSort={(next) => {
        setSort(next);
        props.onSort?.(next);
      }}
    />
  );
}

const meta = {
  title: 'Components/Table',
  component: Table<Row>,
  render: (args) => <Sortable {...args} />,
  args: {
    caption: 'Resources',
    columns,
    rows,
    getRowId: (r: Row) => r.id,
    sort: { columnId: 'updatedAt', direction: 'desc' },
    onSort: fn(),
  },
} satisfies Meta<typeof Table<Row>>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const HiddenCaption: Story = { args: { hideCaption: true } };
export const LongText: Story = {
  args: {
    rows: [
      ...rows,
      {
        id: 'r-4',
        name: 'Data Warehouse Reader',
        owner: 'Analytics',
        notes: 'Needed for the quarter-end close. '.repeat(12) + 'averyveryverylongunbrokentokenthatmustwrapinsteadofoverflowing',
        updatedAt: '2026-09-22',
      },
    ],
  },
};
export const Compact: Story = { args: { density: 'compact' } };
export const NoRows: Story = { args: { rows: [] } };
export const NotSortable: Story = { args: { onSort: undefined, sort: undefined } };
