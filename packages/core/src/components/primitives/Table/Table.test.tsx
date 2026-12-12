import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Table } from './Table';
import type { Column } from './Table.types';
import { nextSort } from './Table';

interface Row {
  id: string;
  name: string;
  count: number;
}

const rows: Row[] = [
  { id: 'a', name: 'Alpha', count: 1 },
  { id: 'b', name: 'Beta', count: 2 },
];

const columns: Column<Row>[] = [
  { id: 'name', header: 'Name', cell: (r) => r.name, width: '10rem' },
  { id: 'count', header: 'Count', cell: (r) => <strong>{r.count}</strong>, align: 'end' },
];

const renderTable = (props: Partial<Parameters<typeof Table<Row>>[0]> = {}) =>
  render(<Table caption="Items" columns={columns} rows={rows} getRowId={(r) => r.id} {...props} />);

const bodyRows = () => within(screen.getAllByRole('rowgroup')[1]!).queryAllByRole('row');

describe('Table', () => {
  it('names the table by its caption', () => {
    renderTable();
    expect(screen.getByRole('table', { name: 'Items' })).toBeInTheDocument();
  });

  it('keeps the accessible name when the caption is visually hidden', () => {
    renderTable({ hideCaption: true });
    expect(screen.getByRole('table', { name: 'Items' })).toBeInTheDocument();
  });

  it('renders one column header per column, in order, scoped to its column', () => {
    renderTable();
    const headers = screen.getAllByRole('columnheader');
    expect(headers.map((h) => h.textContent)).toEqual(['Name', 'Count']);
    headers.forEach((h) => {
      expect(h).toHaveAttribute('scope', 'col');
    });
  });

  it('renders one row per item with cells from each column', () => {
    renderTable();
    expect(bodyRows()).toHaveLength(2);
    const cells = within(bodyRows()[1]!).getAllByRole('cell');
    expect(cells.map((c) => c.textContent)).toEqual(['Beta', '2']);
  });

  it('renders whatever the cell function returns, including elements', () => {
    renderTable();
    expect(within(bodyRows()[0]!).getByText('1').tagName).toBe('STRONG');
  });

  it('applies column width to the header and alignment to header and cells', () => {
    renderTable();
    const [nameHeader, countHeader] = screen.getAllByRole('columnheader');
    expect(nameHeader!.style.width).toBe('10rem');
    expect(countHeader).toHaveAttribute('data-align', 'end');
    expect(within(bodyRows()[0]!).getAllByRole('cell')[1]).toHaveAttribute('data-align', 'end');
  });

  it('renders headers and an empty body when there are no rows', () => {
    renderTable({ rows: [] });
    expect(screen.getAllByRole('columnheader')).toHaveLength(2);
    expect(bodyRows()).toHaveLength(0);
  });

  it('follows the order of the rows it is given (no sorting of its own)', () => {
    renderTable({ rows: [rows[1]!, rows[0]!] });
    expect(bodyRows().map((r) => within(r).getAllByRole('cell')[0]!.textContent)).toEqual(['Beta', 'Alpha']);
  });

  it('the scroll container is a named region reachable with Tab', async () => {
    const user = userEvent.setup();
    renderTable();
    await user.tab();
    expect(screen.getByRole('region', { name: 'Items' })).toHaveFocus();
  });

  describe('sorting', () => {
    const sortable: Column<Row>[] = [
      { id: 'name', header: 'Name', cell: (r) => r.name, sortable: true },
      { id: 'count', header: 'Count', cell: (r) => r.count, sortable: true, firstSortDirection: 'desc' },
      { id: 'plain', header: 'Plain', cell: () => '-' },
    ];

    const renderSortable = (sort?: { columnId: string; direction: 'asc' | 'desc' }) => {
      const onSort = vi.fn();
      const user = userEvent.setup();
      renderTable({ columns: sortable, sort, onSort });
      return { onSort, user };
    };

    it('renders sortable headers as buttons and the rest as plain text', () => {
      renderSortable();
      expect(screen.getByRole('button', { name: 'Name' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Count' })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Plain' })).not.toBeInTheDocument();
    });

    it('renders no sort buttons without onSort, even for sortable columns', () => {
      renderTable({ columns: sortable });
      expect(screen.queryAllByRole('button')).toHaveLength(0);
    });

    it.each([
      ['asc', 'ascending'],
      ['desc', 'descending'],
    ] as const)('marks the sorted column %s with aria-sort="%s" and no other column', (direction, aria) => {
      renderSortable({ columnId: 'name', direction });
      const [name, count, plain] = screen.getAllByRole('columnheader');
      expect(name).toHaveAttribute('aria-sort', aria);
      expect(count).not.toHaveAttribute('aria-sort');
      expect(plain).not.toHaveAttribute('aria-sort');
    });

    it('clicking an unsorted column reports it ascending by default', async () => {
      const { onSort, user } = renderSortable({ columnId: 'count', direction: 'asc' });
      await user.click(screen.getByRole('button', { name: 'Name' }));
      expect(onSort).toHaveBeenCalledWith({ columnId: 'name', direction: 'asc' });
    });

    it('clicking an unsorted column uses its firstSortDirection', async () => {
      const { onSort, user } = renderSortable();
      await user.click(screen.getByRole('button', { name: 'Count' }));
      expect(onSort).toHaveBeenCalledWith({ columnId: 'count', direction: 'desc' });
    });

    it.each([
      ['asc', 'desc'],
      ['desc', 'asc'],
    ] as const)('clicking the column sorted %s reports %s', async (current, next) => {
      const { onSort, user } = renderSortable({ columnId: 'name', direction: current });
      await user.click(screen.getByRole('button', { name: 'Name' }));
      expect(onSort).toHaveBeenCalledWith({ columnId: 'name', direction: next });
    });

    it('does not reorder rows itself after a click', async () => {
      const { user } = renderSortable();
      await user.click(screen.getByRole('button', { name: 'Name' }));
      expect(bodyRows().map((r) => within(r).getAllByRole('cell')[0]!.textContent)).toEqual(['Alpha', 'Beta']);
    });

    it.each(['{Enter}', '[Space]'])('sorts from the keyboard with %s', async (key) => {
      const { onSort, user } = renderSortable();
      screen.getByRole('button', { name: 'Name' }).focus();
      await user.keyboard(key);
      expect(onSort).toHaveBeenCalledTimes(1);
    });

    it('hides the sort icon from assistive tech', () => {
      renderSortable();
      expect(screen.getByRole('button', { name: 'Name' }).querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('nextSort: unsorted → first direction, sorted → toggled', () => {
      const col = sortable[1]!;
      expect(nextSort(col, undefined)).toEqual({ columnId: 'count', direction: 'desc' });
      expect(nextSort(col, { columnId: 'name', direction: 'desc' })).toEqual({ columnId: 'count', direction: 'desc' });
      expect(nextSort(col, { columnId: 'count', direction: 'desc' })).toEqual({ columnId: 'count', direction: 'asc' });
    });

    it('has no axe violations when sorted', async () => {
      const { container } = render(
        <Table
          caption="Items"
          columns={sortable}
          rows={rows}
          getRowId={(r) => r.id}
          sort={{ columnId: 'name', direction: 'asc' }}
          onSort={() => {}}
        />,
      );
      await expectNoA11yViolations(container);
    });
  });

  it.each([
    [undefined, 'comfortable'],
    ['compact', 'compact'],
  ] as const)('density %s renders as %s', (density, expected) => {
    renderTable({ density });
    expect(screen.getByRole('table')).toHaveAttribute('data-density', expected);
  });

  describe('onRowClick', () => {
    const linkColumns: Column<Row>[] = [
      { id: 'name', header: 'Name', cell: (r) => <a href={`#${r.id}`}>{r.name}</a> },
      { id: 'count', header: 'Count', cell: (r) => r.count },
    ];

    it('fires with the row when a plain cell is clicked', async () => {
      const onRowClick = vi.fn();
      renderTable({ onRowClick });
      await userEvent.click(within(bodyRows()[1]!).getByText('2'));
      expect(onRowClick).toHaveBeenCalledWith(rows[1]);
    });

    it('ignores clicks on links (or other controls) inside the row', async () => {
      const onRowClick = vi.fn();
      renderTable({ columns: linkColumns, onRowClick });
      await userEvent.click(screen.getByRole('link', { name: 'Alpha' }));
      expect(onRowClick).not.toHaveBeenCalled();
    });

    it('ignores a click that ends a text selection', async () => {
      const onRowClick = vi.fn();
      renderTable({ onRowClick });
      const spy = vi.spyOn(window, 'getSelection').mockReturnValue({ toString: () => 'Alpha' } as Selection);
      await userEvent.click(within(bodyRows()[0]!).getByText('Alpha'));
      expect(onRowClick).not.toHaveBeenCalled();
      spy.mockRestore();
    });

    it('marks rows clickable only when a handler is given', () => {
      const { unmount } = renderTable();
      expect(bodyRows()[0]).not.toHaveAttribute('data-clickable');
      unmount();
      renderTable({ onRowClick: () => {} });
      expect(bodyRows()[0]).toHaveAttribute('data-clickable');
    });
  });

  describe('selection', () => {
    const three: Row[] = [
      { id: 'a', name: 'Alpha', count: 1 },
      { id: 'b', name: 'Beta', count: 2 },
      { id: 'c', name: 'Gamma', count: 3 },
    ];

    function setupSelection(initial: string[] = [], onRowClick?: (row: Row) => void) {
      const onChange = vi.fn();
      const user = userEvent.setup();
      const props = (selected: string[]) => ({
        rows: three,
        onRowClick,
        selection: {
          selectedIds: new Set(selected),
          onChange,
          isSelectable: (r: Row) => r.id !== 'c',
          rowLabel: (r: Row) => `Select ${r.name}`,
          allLabel: 'Select all on this page',
        },
      });
      const view = renderTable(props(initial));
      const rerender = (selected: string[]) =>
        view.rerender(<Table caption="Items" columns={columns} getRowId={(r) => r.id} {...props(selected)} />);
      const all = () => screen.getByRole('checkbox', { name: 'Select all on this page' }) as HTMLInputElement;
      return { onChange, user, rerender, all };
    }

    it('adds a labelled checkbox per row and disables rows that are not selectable', () => {
      setupSelection();
      expect(screen.getByRole('checkbox', { name: 'Select Alpha' })).toBeEnabled();
      expect(screen.getByRole('checkbox', { name: 'Select Gamma' })).toBeDisabled();
    });

    it('toggling a row emits the new selection', async () => {
      const { onChange, user } = setupSelection(['a']);
      await user.click(screen.getByRole('checkbox', { name: 'Select Beta' }));
      expect([...onChange.mock.calls[0]![0]]).toEqual(['a', 'b']);
      await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }));
      expect([...onChange.mock.calls[1]![0]]).toEqual([]);
    });

    it('select-all selects only the selectable rows, and clears them when all are selected', async () => {
      const { onChange, user, rerender, all } = setupSelection();
      await user.click(all());
      expect([...onChange.mock.calls[0]![0]].sort()).toEqual(['a', 'b']);
      rerender(['a', 'b']);
      expect(all().checked).toBe(true);
      await user.click(all());
      expect([...onChange.mock.calls[1]![0]]).toEqual([]);
    });

    it('select-all is indeterminate when some selectable rows are selected', () => {
      const { all, rerender } = setupSelection(['a']);
      expect(all().indeterminate).toBe(true);
      expect(all().checked).toBe(false);
      rerender([]);
      expect(all().indeterminate).toBe(false);
    });

    it('select-all keeps selections the page does not show', async () => {
      const { onChange, user } = setupSelection(['other-page']);
      await user.click(screen.getByRole('checkbox', { name: 'Select all on this page' }));
      expect([...onChange.mock.calls[0]![0]].sort()).toEqual(['a', 'b', 'other-page']);
    });

    it('marks selected rows with aria-selected', () => {
      setupSelection(['b']);
      expect(bodyRows()[1]).toHaveAttribute('aria-selected', 'true');
      expect(bodyRows()[0]).toHaveAttribute('aria-selected', 'false');
    });

    it('clicking a checkbox does not trigger the row click', async () => {
      const onRowClick = vi.fn();
      const { user } = setupSelection([], onRowClick);
      await user.click(screen.getByRole('checkbox', { name: 'Select Alpha' }));
      expect(onRowClick).not.toHaveBeenCalled();
    });

    it('has no axe violations with selection', async () => {
      const { onChange } = setupSelection(['a']);
      void onChange;
      await expectNoA11yViolations(document.body);
    });
  });

  it('marks only the active row with aria-current', () => {
    renderTable({ activeRowId: 'b' });
    const [first, second] = bodyRows();
    expect(first).not.toHaveAttribute('aria-current');
    expect(second).toHaveAttribute('aria-current', 'true');
  });

  it('has no axe violations', async () => {
    const { container } = renderTable();
    await expectNoA11yViolations(container);
  });
});
