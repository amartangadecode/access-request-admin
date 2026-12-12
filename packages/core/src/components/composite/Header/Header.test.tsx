import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Header } from './Header';
import type { HeaderProps } from './Header.types';

const onSignOut = vi.fn();
const baseProps: HeaderProps = {
  appName: 'Ping Governance',
  homeHref: '/home',
  navLabel: 'Main',
  navItems: [
    { label: 'Requests', href: '/requests', current: true },
    { label: 'Reports', href: '/reports' },
  ],
  user: { name: 'Jordan Lee' },
  userMenuItems: [{ id: 'sign-out', label: 'Sign out', onSelect: onSignOut }],
};

describe('Header', () => {
  it('renders a banner landmark with the app name linking to homeHref', () => {
    render(<Header {...baseProps} />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ping Governance' })).toHaveAttribute('href', '/home');
  });

  it('renders menu options in a nav landmark named by navLabel', () => {
    render(<Header {...baseProps} />);
    const nav = screen.getByRole('navigation', { name: 'Main' });
    expect(nav).toContainElement(screen.getByRole('link', { name: 'Requests' }));
  });

  it('marks only the current menu option with aria-current="page"', () => {
    render(<Header {...baseProps} />);
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Reports' })).not.toHaveAttribute('aria-current');
  });

  it('omits the nav landmark when there are no menu options', () => {
    render(<Header {...baseProps} navItems={[]} />);
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('names the account menu by the user and hides the initials from assistive tech', () => {
    render(<Header {...baseProps} />);
    const trigger = screen.getByRole('button', { name: 'Jordan Lee' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(screen.getByText('JL')).toHaveAttribute('aria-hidden', 'true');
  });

  it('tab order is app name, menu options, then account menu', async () => {
    const user = userEvent.setup();
    render(<Header {...baseProps} />);
    await user.tab();
    expect(screen.getByRole('link', { name: 'Ping Governance' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('link', { name: 'Reports' })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'Jordan Lee' })).toHaveFocus();
  });

  it('the account menu works from the keyboard', async () => {
    const user = userEvent.setup();
    render(<Header {...baseProps} />);
    screen.getByRole('button', { name: 'Jordan Lee' }).focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('menuitem', { name: 'Sign out' })).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it('shows the user without a button when there are no account actions', () => {
    render(<Header {...baseProps} userMenuItems={[]} />);
    expect(screen.getByText('Jordan Lee')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('renders no account area without a user', () => {
    render(<Header {...baseProps} user={undefined} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(screen.queryByText('JL')).not.toBeInTheDocument();
  });

  it('renders links through renderLink when given', () => {
    render(
      <Header
        {...baseProps}
        renderLink={({ href, children, ...rest }) => (
          <a {...rest} href={href} data-router-link="">
            {children}
          </a>
        )}
      />,
    );
    expect(screen.getByRole('link', { name: 'Ping Governance' })).toHaveAttribute('data-router-link');
    expect(screen.getByRole('link', { name: 'Requests' })).toHaveAttribute('aria-current', 'page');
  });

  it('has no axe violations', async () => {
    const { container } = render(<Header {...baseProps} />);
    await expectNoA11yViolations(container);
  });
});
