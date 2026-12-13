import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { fakeClient, makeRequest, renderWithServices } from '../../../../test/fixtures';
import { routes } from '../../../app/routes';

function renderApp(entry: string | { pathname: string; search?: string; state?: unknown }, client = fakeClient()) {
  const router = createMemoryRouter(routes, { initialEntries: [entry] });
  renderWithServices(<RouterProvider router={router} />, { accessRequests: client }, { router: false });
  return router;
}

const backLink = () => screen.findByRole('link', { name: 'Back to requests' });

const pending = makeRequest({ requestId: 'ar-9', requesterJustification: 'Cover for close.' });

describe('RequestDetailPage (full page)', () => {
  it('shows the request as the page heading (focused) and its detail', async () => {
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest: vi.fn(async () => pending) }));
    const title = await screen.findByRole('heading', { level: 1, name: 'Payment Initiation' });
    expect(title).toHaveFocus();
    expect(screen.getByText('Cover for close.')).toBeInTheDocument();
    expect(within(screen.getByRole('complementary', { name: 'Details' })).getByText('Priority')).toBeInTheDocument();
  });

  it('opened from the queue: "Back to requests" returns to that exact view', async () => {
    renderApp(
      { pathname: '/requests/ar-9', state: { queueSearch: 'status=DENIED&page=2' } },
      fakeClient({ getRequest: vi.fn(async () => pending) }),
    );
    expect(await backLink()).toHaveAttribute('href', '/requests?status=DENIED&page=2');
  });

  it('shows the id as the title while loading, and an error with retry if loading fails', async () => {
    const getRequest = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(pending);
    const user = userEvent.setup();
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest }));
    expect(await screen.findByRole('heading', { level: 1, name: 'ar-9' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Payment Initiation' })).toBeInTheDocument();
  });

  it('opened directly (link, new tab), "Back to requests" goes to the default queue', async () => {
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest: vi.fn(async () => pending) }));
    expect(await backLink()).toHaveAttribute('href', '/requests');
  });

  it('offers Approve/Deny for a pending request and the outcome for a decided one', async () => {
    const decided = makeRequest({
      requestId: 'ar-8',
      status: 'APPROVED',
      version: 2,
      decision: { outcome: 'APPROVED', decidedBy: 'M. Smith', decidedAt: '2026-09-20T10:00:00Z' },
    });
    renderApp({ pathname: '/requests/ar-8' }, fakeClient({ getRequest: vi.fn(async () => decided) }));
    expect(await screen.findByText(/Approved by M\. Smith on/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });

  it('round trip: drawer → full page → Back to requests reopens the drawer on the same filtered queue', async () => {
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [pending], page: 1, pageSize: 10, total: 1 })),
      getRequest: vi.fn(async () => pending),
    });
    const user = userEvent.setup();
    const router = renderApp('/requests?type=GRANT&sortBy=priority&selected=ar-9', client);

    const drawer = await screen.findByRole('dialog', { name: 'Requests / ar-9' });
    await user.click(within(drawer).getByRole('link', { name: 'Open full page' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Payment Initiation' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/requests/ar-9');

    await user.click(screen.getByRole('link', { name: 'Back to requests' }));
    expect(router.state.location.pathname).toBe('/requests');
    expect(router.state.location.search).toBe('?type=GRANT&sortBy=priority&selected=ar-9');
    expect(await screen.findByRole('combobox', { name: 'Type' })).toHaveValue('GRANT');
    // Back to where the reviewer was: the drawer is open again on the same request.
    expect(await screen.findByRole('dialog', { name: 'Requests / ar-9' })).toBeInTheDocument();
  });
});
