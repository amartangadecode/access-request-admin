import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Pagination } from './Pagination';
import type { PaginationProps } from './Pagination.types';
import { pageRange } from './pageRange';

const labels: PaginationProps['labels'] = {
  nav: 'Pagination',
  first: 'First page',
  previous: 'Previous page',
  next: 'Next page',
  last: 'Last page',
  pageSize: 'Rows per page',
  range: (from, to, total) => (total === 0 ? 'No results' : `${from}–${to} of ${total}`),
};

function setup(props: Partial<PaginationProps> = {}) {
  const onPageChange = vi.fn();
  const onPageSizeChange = vi.fn();
  const user = userEvent.setup();
  const view = render(
    <Pagination
      page={2}
      pageSize={25}
      total={112}
      onPageChange={onPageChange}
      pageSizeOptions={[10, 25, 50]}
      onPageSizeChange={onPageSizeChange}
      labels={labels}
      {...props}
    />,
  );
  const button = (name: string) => screen.getByRole('button', { name });
  return { user, onPageChange, onPageSizeChange, view, button };
}

describe('pageRange', () => {
  it.each([
    [1, 25, 112, { from: 1, to: 25, lastPage: 5 }],
    [2, 25, 112, { from: 26, to: 50, lastPage: 5 }],
    [5, 25, 112, { from: 101, to: 112, lastPage: 5 }],
    [1, 25, 25, { from: 1, to: 25, lastPage: 1 }],
    [1, 25, 7, { from: 1, to: 7, lastPage: 1 }],
    [1, 25, 0, { from: 0, to: 0, lastPage: 1 }],
    [9, 25, 112, { from: 101, to: 112, lastPage: 5 }],
    [0, 25, 112, { from: 1, to: 25, lastPage: 5 }],
  ])('page %i, size %i, total %i → %o', (page, size, total, expected) => {
    expect(pageRange(page, size, total)).toEqual(expected);
  });
});

describe('Pagination', () => {
  describe('summary', () => {
    it('shows the visible range and total', () => {
      setup();
      expect(screen.getByText('26–50 of 112')).toBeInTheDocument();
    });

    it('clamps the last range to total on the final page', () => {
      setup({ page: 5 });
      expect(screen.getByText('101–112 of 112')).toBeInTheDocument();
    });

    it('passes zeros to the range label when there are no results', () => {
      setup({ page: 1, total: 0 });
      expect(screen.getByText('No results')).toBeInTheDocument();
    });
  });

  describe('navigation', () => {
    it('emits page ± 1 for previous/next and 1 or the last page for first/last', async () => {
      const { user, onPageChange, button } = setup({ page: 3 });
      await user.click(button('Previous page'));
      await user.click(button('Next page'));
      await user.click(button('First page'));
      await user.click(button('Last page'));
      expect(onPageChange.mock.calls.map(([p]) => p)).toEqual([2, 4, 1, 5]);
    });

    it('disables first and previous on page 1, keeping them in place', () => {
      const { button } = setup({ page: 1 });
      expect(button('First page')).toBeDisabled();
      expect(button('Previous page')).toBeDisabled();
      expect(button('Next page')).toBeEnabled();
    });

    it('disables next and last on the last page, keeping them in place', () => {
      const { button } = setup({ page: 5 });
      expect(button('Next page')).toBeDisabled();
      expect(button('Last page')).toBeDisabled();
      expect(button('Previous page')).toBeEnabled();
    });

    it.each([7, 0])('disables all navigation when everything fits on one page (total %i)', (total) => {
      const { button } = setup({ page: 1, total });
      ['First page', 'Previous page', 'Next page', 'Last page'].forEach((name) => {
        expect(button(name)).toBeDisabled();
      });
    });

    it('disables every control when disabled is set', () => {
      setup({ disabled: true });
      screen.getAllByRole('button').forEach((b) => {
        expect(b).toBeDisabled();
      });
      expect(screen.getByRole('combobox')).toBeDisabled();
    });
  });

  describe('page size', () => {
    it('renders the page-size select only when options and handler are both given', () => {
      setup({ onPageSizeChange: undefined });
      expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    });

    it('shows the current page size and emits the chosen size as a number', async () => {
      const { user, onPageSizeChange } = setup();
      const select = screen.getByRole('combobox', { name: 'Rows per page' });
      expect(select).toHaveValue('25');
      await user.selectOptions(select, '50');
      expect(onPageSizeChange).toHaveBeenCalledWith(50);
    });
  });

  describe('accessibility', () => {
    it('renders a nav landmark named by labels.nav', () => {
      setup();
      expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    });

    it('gives each icon-only button an accessible name and hides its icon', () => {
      const { button } = setup();
      const next = button('Next page');
      expect(next.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('is operable from the keyboard in visual order', async () => {
      const { user, onPageChange } = setup({ page: 3 });
      await user.tab();
      expect(screen.getByRole('combobox')).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'First page' })).toHaveFocus();
      await user.tab();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Next page' })).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(onPageChange).toHaveBeenCalledWith(4);
    });

    it('has no axe violations', async () => {
      const { view } = setup();
      await expectNoA11yViolations(view.container);
    });
  });
});
