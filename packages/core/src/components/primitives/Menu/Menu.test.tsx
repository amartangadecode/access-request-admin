import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Menu } from './Menu';

function setup() {
  const onSelect = vi.fn();
  const items = ['Profile', 'Settings', 'Sign out'].map((label) => ({
    id: label,
    label,
    onSelect: () => onSelect(label),
  }));
  const user = userEvent.setup();
  const view = render(
    <>
      <Menu trigger="Account" items={items} />
      <button type="button">After</button>
    </>,
  );
  const trigger = screen.getByRole('button', { name: 'Account' });
  const menuItems = () => screen.getAllByRole('menuitem');
  return { user, onSelect, trigger, menuItems, view };
}

describe('Menu', () => {
  it('announces a collapsed menu button and renders no menu while closed', () => {
    const { trigger } = setup();
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('clicking the trigger opens the menu, wires aria-controls and focuses the first item', async () => {
    const { user, trigger, menuItems } = setup();
    await user.click(trigger);
    const menu = screen.getByRole('menu', { name: 'Account' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(trigger).toHaveAttribute('aria-controls', menu.id);
    expect(menuItems()[0]).toHaveFocus();
  });

  it.each(['{Enter}', '[Space]', '{ArrowDown}'])('opens on %s with focus on the first item', async (key) => {
    const { user, trigger, menuItems } = setup();
    trigger.focus();
    await user.keyboard(key);
    expect(menuItems()[0]).toHaveFocus();
  });

  it('ArrowUp opens with focus on the last item', async () => {
    const { user, trigger, menuItems } = setup();
    trigger.focus();
    await user.keyboard('{ArrowUp}');
    expect(menuItems()[2]).toHaveFocus();
  });

  it('arrow keys move focus and wrap at both ends', async () => {
    const { user, trigger, menuItems } = setup();
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    await user.keyboard('{ArrowDown}');
    expect(menuItems()[1]).toHaveFocus();
    await user.keyboard('{ArrowDown}{ArrowDown}');
    expect(menuItems()[0]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(menuItems()[2]).toHaveFocus();
  });

  it('Home and End jump to the first and last item', async () => {
    const { user, trigger, menuItems } = setup();
    trigger.focus();
    await user.keyboard('{ArrowDown}{End}');
    expect(menuItems()[2]).toHaveFocus();
    await user.keyboard('{Home}');
    expect(menuItems()[0]).toHaveFocus();
  });

  it('typing a letter focuses the next item starting with it, wrapping around', async () => {
    const { user, trigger, menuItems } = setup();
    trigger.focus();
    await user.keyboard('{ArrowDown}s');
    expect(menuItems()[1]).toHaveFocus();
    await user.keyboard('s');
    expect(menuItems()[2]).toHaveFocus();
    await user.keyboard('s');
    expect(menuItems()[1]).toHaveFocus();
  });

  it('Escape closes the menu and returns focus to the trigger', async () => {
    const { user, trigger } = setup();
    trigger.focus();
    await user.keyboard('{ArrowDown}{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('Enter on an item runs its action once, closes and returns focus', async () => {
    const { user, trigger, onSelect } = setup();
    trigger.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(onSelect).toHaveBeenCalledWith('Settings');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('clicking an item runs its action', async () => {
    const { user, trigger, onSelect } = setup();
    await user.click(trigger);
    await user.click(screen.getByRole('menuitem', { name: 'Sign out' }));
    expect(onSelect).toHaveBeenCalledWith('Sign out');
  });

  it('Tab closes the menu and moves focus to the next element', async () => {
    const { user, trigger } = setup();
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    await user.tab();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('a press outside closes the menu', async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    await user.click(screen.getByRole('button', { name: 'After' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('clicking the trigger again closes the menu', async () => {
    const { user, trigger } = setup();
    await user.click(trigger);
    await user.click(trigger);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('does not open when there are no items', async () => {
    const user = userEvent.setup();
    render(<Menu trigger="Empty" items={[]} />);
    await user.click(screen.getByRole('button', { name: 'Empty' }));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens below by default and beside the trigger with placement right-end', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Menu trigger="Account" items={[{ id: 'a', label: 'A', onSelect: () => {} }]} />);
    await user.click(screen.getByRole('button', { name: 'Account' }));
    expect(screen.getByRole('menu')).toHaveAttribute('data-placement', 'bottom');
    rerender(<Menu trigger="Account" items={[{ id: 'a', label: 'A', onSelect: () => {} }]} placement="right-end" />);
    expect(screen.getByRole('menu')).toHaveAttribute('data-placement', 'right-end');
  });

  it('can hide the chevron', () => {
    render(<Menu trigger="Account" items={[]} showIndicator={false} />);
    expect(screen.getByRole('button').querySelector('svg')).toBeNull();
  });

  it('has no axe violations closed or open', async () => {
    const { user, trigger, view } = setup();
    await expectNoA11yViolations(view.container);
    await user.click(trigger);
    await expectNoA11yViolations(view.container);
  });
});
