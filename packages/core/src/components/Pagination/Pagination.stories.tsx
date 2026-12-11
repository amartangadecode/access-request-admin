import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { fn } from 'storybook/test';
import { Pagination } from './Pagination';
import type { PaginationProps } from './Pagination.types';

// Stateful wrapper: the story owns page and page size, like a real page would.
function Controlled(props: PaginationProps) {
  const [page, setPage] = useState(props.page);
  const [pageSize, setPageSize] = useState(props.pageSize);
  return (
    <Pagination
      {...props}
      page={page}
      pageSize={pageSize}
      onPageChange={(next) => {
        setPage(next);
        props.onPageChange(next);
      }}
      onPageSizeChange={(next) => {
        setPageSize(next);
        setPage(1);
        props.onPageSizeChange?.(next);
      }}
    />
  );
}

const meta = {
  title: 'Components/Pagination',
  component: Pagination,
  render: (args) => <Controlled {...args} />,
  args: {
    page: 2,
    pageSize: 25,
    total: 112,
    onPageChange: fn(),
    pageSizeOptions: [10, 25, 50, 100],
    onPageSizeChange: fn(),
    labels: {
      nav: 'Pagination',
      first: 'First page',
      previous: 'Previous page',
      next: 'Next page',
      last: 'Last page',
      pageSize: 'Rows per page',
      range: (from, to, total) => (total === 0 ? 'No results' : `${from}–${to} of ${total}`),
    },
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const FirstPage: Story = { args: { page: 1 } };
export const LastPage: Story = { args: { page: 5 } };
export const SinglePage: Story = { args: { page: 1, total: 7 } };
export const NoResults: Story = { args: { page: 1, total: 0 } };
export const WithoutPageSize: Story = { args: { pageSizeOptions: undefined } };
export const Disabled: Story = { args: { disabled: true } };
