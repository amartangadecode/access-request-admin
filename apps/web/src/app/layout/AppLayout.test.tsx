import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import { renderWithServices } from '../../../test/fixtures';
import { routes } from '../routes';

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  renderWithServices(<RouterProvider router={router} />, {}, { router: false });
  return router;
}

describe('app shell', () => {
  it('the account menu offers Profile and Log out', async () => {
    const user = userEvent.setup();
    renderAt('/profile');
    await user.click(await screen.findByRole('button', { name: 'Test Reviewer' }));
    expect(screen.getAllByRole('menuitem').map((i) => i.textContent)).toEqual(['Profile', 'Log out']);
  });

  it('Log out leaves the app shell for the signed-out screen, which offers logging in again', async () => {
    const user = userEvent.setup();
    const router = renderAt('/profile');
    await user.click(await screen.findByRole('button', { name: 'Test Reviewer' }));
    await user.click(screen.getByRole('menuitem', { name: 'Log out' }));
    expect(await screen.findByRole('heading', { name: 'You have logged out' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/signed-out');
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Log in again' })).toHaveAttribute('href', '/requests');
  });
});
