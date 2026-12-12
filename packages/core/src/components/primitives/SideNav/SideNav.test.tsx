import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { SideNav } from './SideNav';
import type { SideNavItem } from './SideNav.types';

const items: SideNavItem[] = [
  { label: 'Requests', href: '/requests', current: true, icon: <svg data-testid="icon" /> },
  { label: 'Profile', href: '/profile', icon: <svg /> },
];

describe('SideNav', () => {
  it('renders a nav landmark named by label with one link per item, in order', () => {
    render(<SideNav label="Main" items={items} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toBeInTheDocument();
    expect(screen.getAllByRole('link').map((l) => l.getAttribute('href'))).toEqual(['/requests', '/profile']);
  });

  it('names each link by its label, with the icon hidden from assistive tech', () => {
    render(<SideNav label="Main" items={items} />);
    expect(screen.getByRole('link', { name: 'Requests' })).toBeInTheDocument();
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('marks only the current item with aria-current="page"', () => {
    render(<SideNav label="Main" items={items} />);
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Profile' })).not.toHaveAttribute('aria-current');
  });

  it.each(['full', 'rail'] as const)('in the %s variant every link keeps its label as accessible name', (variant) => {
    render(<SideNav label="Main" items={items} variant={variant} />);
    expect(screen.getByRole('navigation').parentElement).toHaveAttribute('data-variant', variant);
    expect(screen.getByRole('link', { name: 'Requests' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Profile' })).toBeInTheDocument();
  });

  it('renders end-placed items in a separate list after the start items', () => {
    render(
      <SideNav
        label="Main"
        items={[
          { label: 'Profile', href: '/profile', placement: 'end' },
          { label: 'Requests', href: '/requests' },
          { label: 'Reports', href: '/reports' },
        ]}
      />,
    );
    const lists = screen.getAllByRole('list');
    expect(lists).toHaveLength(2);
    expect(
      within(lists[0]!)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Requests', 'Reports']);
    expect(
      within(lists[1]!)
        .getAllByRole('link')
        .map((l) => l.textContent),
    ).toEqual(['Profile']);
  });

  it('renders a single list when no item is placed at the end', () => {
    render(<SideNav label="Main" items={items} />);
    expect(screen.getAllByRole('list')).toHaveLength(1);
  });

  it('renders header above and footer below the nav landmark', () => {
    render(<SideNav label="Main" items={items} header={<a href="/">Brand</a>} footer={<button type="button">Account</button>} />);
    const nav = screen.getByRole('navigation');
    const brand = screen.getByRole('link', { name: 'Brand' });
    const account = screen.getByRole('button', { name: 'Account' });
    expect(nav).not.toContainElement(brand);
    expect(brand.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(nav.compareDocumentPosition(account) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('defaults to the full variant', () => {
    render(<SideNav label="Main" items={items} />);
    expect(screen.getByRole('navigation').parentElement).toHaveAttribute('data-variant', 'full');
  });

  it('renders links through renderLink when given', () => {
    render(
      <SideNav
        label="Main"
        items={items}
        renderLink={({ children, ...rest }) => (
          <a {...rest} data-router="">
            {children}
          </a>
        )}
      />,
    );
    screen.getAllByRole('link').forEach((link) => {
      expect(link).toHaveAttribute('data-router');
    });
  });

  it('is operable with Tab in order', async () => {
    const user = userEvent.setup();
    render(<SideNav label="Main" items={items} />);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Profile' })).toHaveFocus();
  });

  it.each(['full', 'rail'] as const)('has no axe violations (%s)', async (variant) => {
    const { container } = render(<SideNav label="Main" items={items} variant={variant} />);
    await expectNoA11yViolations(container);
  });
});
