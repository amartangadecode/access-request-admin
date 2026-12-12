import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeClient, makeRequest, renderWithServices } from '../../../../test/fixtures';
import { routes } from '../../../app/routes';
import { rememberQueueSearch } from '../shared/queueLocation';

function renderApp(entry: string | { pathname: string; search?: string; state?: unknown }, client = fakeClient()) {
  const router = createMemoryRouter(routes, { initialEntries: [entry] });
  renderWithServices(<RouterProvider router={router} />, { accessRequests: client }, { router: false });
  return router;
}

/** The breadcrumb's "Requests" link (the sidebar has one with the same name). */
const crumbLink = async () => within(await screen.findByRole('navigation', { name: 'Breadcrumb' })).getByRole('link', { name: 'Requests' });

const pending = makeRequest({ requestId: 'ar-9', requesterJustification: 'Cover for close.' });

describe('RequestDetailPage (full page)', () => {
  afterEach(() => sessionStorage.clear());

  it('shows a breadcrumb, the request as the page heading (focused) and its detail', async () => {
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest: vi.fn(async () => pending) }));
    const crumbs = await screen.findByRole('navigation', { name: 'Breadcrumb' });
    expect(within(crumbs).getByRole('link', { name: 'Requests' })).toBeInTheDocument();
    expect(within(crumbs).getByText('ar-9').closest('[aria-current]')).toHaveAttribute('aria-current', 'page');
    const title = await screen.findByRole('heading', { level: 1, name: 'Payment Initiation' });
    expect(title).toHaveFocus();
    expect(screen.getByText('Cover for close.')).toBeInTheDocument();
    expect(within(screen.getByRole('complementary', { name: 'Details' })).getByText('Priority')).toBeInTheDocument();
  });

  it('opened from the queue: "Back to requests" returns to that view, and there is no breadcrumb', async () => {
    renderApp(
      { pathname: '/requests/ar-9', state: { queueSearch: 'status=DENIED&page=2' } },
      fakeClient({ getRequest: vi.fn(async () => pending) }),
    );
    expect(await screen.findByRole('link', { name: 'Back to requests' })).toHaveAttribute('href', '/requests?status=DENIED&page=2');
    expect(screen.queryByRole('navigation', { name: 'Breadcrumb' })).not.toBeInTheDocument();
  });

  it('opened from the default queue view (empty search) still counts as coming from the queue', async () => {
    renderApp({ pathname: '/requests/ar-9', state: { queueSearch: '' } }, fakeClient({ getRequest: vi.fn(async () => pending) }));
    expect(await screen.findByRole('link', { name: 'Back to requests' })).toHaveAttribute('href', '/requests');
  });

  it('opened directly: a breadcrumb instead of a back link', async () => {
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest: vi.fn(async () => pending) }));
    expect(await crumbLink()).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Back to requests' })).not.toBeInTheDocument();
  });

  it('without router state (new tab), it falls back to the last queue view of this tab', async () => {
    rememberQueueSearch('type=REVOKE');
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest: vi.fn(async () => pending) }));
    expect(await crumbLink()).toHaveAttribute('href', '/requests?type=REVOKE');
  });

  it('shows the id as the title while loading, and an error with retry if loading fails', async () => {
    const getRequest = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce(pending);
    const user = userEvent.setup();
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest }));
    expect(await screen.findByRole('heading', { level: 1, name: 'ar-9' })).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Payment Initiation' })).toBeInTheDocument();
  });

  it('with nothing remembered, it returns to the default queue', async () => {
    renderApp({ pathname: '/requests/ar-9' }, fakeClient({ getRequest: vi.fn(async () => pending) }));
    expect(await crumbLink()).toHaveAttribute('href', '/requests');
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

  it('round trip: drawer → full page → Back to requests lands on the same filtered queue', async () => {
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
    expect(router.state.location.search).toBe('?type=GRANT&sortBy=priority');
    expect(await screen.findByRole('combobox', { name: 'Type' })).toHaveValue('GRANT');
  });
});
