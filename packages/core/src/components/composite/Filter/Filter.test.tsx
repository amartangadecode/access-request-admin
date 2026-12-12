import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Filter } from './Filter';
import type { FilterField, FilterValues } from './Filter.types';

const fields: FilterField[] = [
  { kind: 'search', id: 'search', label: 'Search', debounceMs: 300 },
  {
    kind: 'select',
    id: 'state',
    label: 'State',
    options: [
      { value: '', label: 'All' },
      { value: 'OPEN', label: 'Open' },
      { value: 'CLOSED', label: 'Closed' },
    ],
  },
];

function setup(values: FilterValues = {}, extra: { onReset?: () => void; resetLabel?: string } = {}) {
  const onChange = vi.fn();
  const user = userEvent.setup({ delay: null, advanceTimers: vi.advanceTimersByTime });
  const view = render(<Filter label="Filter items" fields={fields} values={values} onChange={onChange} {...extra} />);
  const rerender = (next: FilterValues) =>
    view.rerender(<Filter label="Filter items" fields={fields} values={next} onChange={onChange} {...extra} />);
  return { user, onChange, rerender, view, search: () => screen.getByRole('searchbox', { name: 'Search' }) };
}

describe('Filter', () => {
  // shouldAdvanceTime: Testing Library's async wrapper waits on real timers it cannot detect under Vitest.
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }));
  afterEach(() => vi.useRealTimers());

  describe('rendering', () => {
    it('renders a named search landmark with one labelled control per field, in order', () => {
      setup();
      expect(screen.getByRole('search', { name: 'Filter items' })).toBeInTheDocument();
      const controls = [screen.getByRole('searchbox', { name: 'Search' }), screen.getByRole('combobox', { name: 'State' })];
      expect(controls[0]!.compareDocumentPosition(controls[1]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    });

    it('prepopulates controls from values', () => {
      const { search } = setup({ search: 'payroll', state: 'OPEN' });
      expect(search()).toHaveValue('payroll');
      expect(screen.getByRole('combobox')).toHaveValue('OPEN');
    });

    it('does not call onChange on mount', () => {
      const { onChange } = setup({ search: 'payroll', state: 'OPEN' });
      act(() => vi.runAllTimers());
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('select fields', () => {
    it('emits the full next values and the change', async () => {
      const { user, onChange } = setup({ search: 'pay' });
      await user.selectOptions(screen.getByRole('combobox'), 'Closed');
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange).toHaveBeenCalledWith({ search: 'pay', state: 'CLOSED' }, { id: 'state', value: 'CLOSED' });
    });

    it('emits undefined when the "" option is chosen', async () => {
      const { user, onChange } = setup({ state: 'OPEN' });
      await user.selectOptions(screen.getByRole('combobox'), 'All');
      expect(onChange).toHaveBeenCalledWith({ state: undefined }, { id: 'state', value: undefined });
    });
  });

  describe('search field', () => {
    it('emits only after the debounce delay', async () => {
      const { user, onChange, search } = setup();
      await user.type(search(), 'pay');
      expect(onChange).not.toHaveBeenCalled();
      // Margins absorb the few real milliseconds that shouldAdvanceTime adds.
      act(() => vi.advanceTimersByTime(200));
      expect(onChange).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(100));
      expect(onChange).toHaveBeenCalledWith({ search: 'pay' }, { id: 'search', value: 'pay' });
    });

    it('emits once for a burst of keystrokes', async () => {
      const { user, onChange, search } = setup();
      await user.type(search(), 'payroll');
      act(() => vi.runAllTimers());
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('Enter applies immediately without waiting', async () => {
      const { user, onChange, search } = setup();
      await user.type(search(), 'pay{Enter}');
      expect(onChange).toHaveBeenCalledWith({ search: 'pay' }, { id: 'search', value: 'pay' });
      act(() => vi.runAllTimers());
      expect(onChange).toHaveBeenCalledTimes(1);
    });

    it('trims the value and emits undefined for whitespace-only input', async () => {
      const { user, onChange, search } = setup({ search: 'pay' });
      await user.clear(search());
      await user.type(search(), '   ');
      act(() => vi.runAllTimers());
      expect(onChange).toHaveBeenLastCalledWith({ search: undefined }, { id: 'search', value: undefined });
    });

    it('does not emit when the trimmed text equals the applied value', async () => {
      const { user, onChange, search } = setup({ search: 'pay' });
      await user.type(search(), '  ');
      act(() => vi.runAllTimers());
      expect(onChange).not.toHaveBeenCalled();
    });

    it('adopts an external value change and cancels the pending emit', async () => {
      const { user, onChange, search, rerender } = setup({ search: 'pay' });
      await user.type(search(), 'roll');
      rerender({ search: 'audit' });
      expect(search()).toHaveValue('audit');
      act(() => vi.runAllTimers());
      expect(onChange).not.toHaveBeenCalled();
    });

    it('keeps text typed after a commit when the parent echoes the committed value', async () => {
      const { user, onChange, search, rerender } = setup();
      await user.type(search(), 'pay');
      act(() => vi.runAllTimers());
      await user.type(search(), 'r');
      rerender(onChange.mock.calls[0]![0] as FilterValues);
      expect(search()).toHaveValue('payr');
    });

    it('does not emit a pending value after unmount', async () => {
      const { user, onChange, search, view } = setup();
      await user.type(search(), 'pay');
      view.unmount();
      act(() => vi.runAllTimers());
      expect(onChange).not.toHaveBeenCalled();
    });

    it('merges into values that changed while the debounce was pending', async () => {
      const { user, onChange, search, rerender } = setup();
      await user.type(search(), 'pay');
      rerender({ state: 'OPEN' });
      act(() => vi.runAllTimers());
      expect(onChange).toHaveBeenCalledWith({ state: 'OPEN', search: 'pay' }, { id: 'search', value: 'pay' });
    });
  });

  describe('reset', () => {
    it('renders no reset button unless both onReset and resetLabel are given', () => {
      setup({ state: 'OPEN' }, { onReset: vi.fn() });
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('keeps the reset button in place, disabled while no filter is set, so the layout never shifts', () => {
      const { rerender } = setup({}, { onReset: vi.fn(), resetLabel: 'Clear filters' });
      const button = screen.getByRole('button', { name: 'Clear filters' });
      expect(button).toBeDisabled();
      rerender({ state: 'OPEN' });
      expect(screen.getByRole('button', { name: 'Clear filters' })).toBe(button);
      expect(button).toBeEnabled();
      rerender({});
      expect(button).toBeDisabled();
    });

    it('a disabled reset button does not call onReset', async () => {
      const onReset = vi.fn();
      const { user } = setup({}, { onReset, resetLabel: 'Clear filters' });
      await user.click(screen.getByRole('button', { name: 'Clear filters' }));
      expect(onReset).not.toHaveBeenCalled();
    });

    it('calls onReset when activated from the keyboard', async () => {
      const onReset = vi.fn();
      const { user } = setup({ state: 'OPEN' }, { onReset, resetLabel: 'Clear filters' });
      screen.getByRole('button', { name: 'Clear filters' }).focus();
      await user.keyboard('{Enter}');
      expect(onReset).toHaveBeenCalledTimes(1);
    });
  });

  describe('keyboard', () => {
    it('tab order follows field order, then reset', async () => {
      const { user } = setup({ state: 'OPEN' }, { onReset: () => {}, resetLabel: 'Clear filters' });
      await user.tab();
      expect(screen.getByRole('searchbox')).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('combobox')).toHaveFocus();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Clear filters' })).toHaveFocus();
    });
  });

  it('has no axe violations', async () => {
    vi.useRealTimers();
    const { view } = setup({ state: 'OPEN' }, { onReset: () => {}, resetLabel: 'Clear filters' });
    await expectNoA11yViolations(view.container);
  });
});
