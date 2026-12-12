import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { fakeClient, makeRequest, renderWithServices } from '../../../../test/fixtures';
import { QueuePage } from './QueuePage';

describe('QueuePage', () => {
  it('loads pending requests, most urgent first, 10 per page by default', async () => {
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [makeRequest({ requestId: 'ar-1' })], page: 1, pageSize: 25, total: 1 })),
    });
    renderWithServices(<QueuePage />, { accessRequests: client });
    expect(await screen.findByRole('link', { name: 'ar-1' })).toBeInTheDocument();
    expect(client.listRequests).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PENDING', sortBy: 'dueDate', sortDir: 'asc', page: 1, pageSize: 10 }),
      expect.anything(),
    );
  });

  it('shows "—" for missing optional fields and renders unknown risk flags', async () => {
    const odd = makeRequest({
      requestId: 'ar-2',
      requester: { name: 'Bot' },
      resource: { name: 'X' },
      dueDate: undefined,
      riskFlags: ['BRAND_NEW_FLAG'],
    });
    const client = fakeClient({ listRequests: vi.fn(async () => ({ items: [odd], page: 1, pageSize: 25, total: 1 })) });
    renderWithServices(<QueuePage />, { accessRequests: client });
    const row = (await screen.findByRole('link', { name: 'ar-2' })).closest('tr')!;
    expect(within(row).getAllByText('—').length).toBeGreaterThan(0);
    expect(within(row).getByText('Brand new flag')).toBeInTheDocument();
  });

  it('opening a request shows its detail; a decision refreshes the queue', async () => {
    // A small stateful fake: after deciding, reads return the decided record (like the real API).
    let current = makeRequest({ requestId: 'ar-3', requesterJustification: 'Needed for close.' });
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [current], page: 1, pageSize: 25, total: 1 })),
      getRequest: vi.fn(async () => current),
      decide: vi.fn(async () => {
        current = {
          ...current,
          status: 'APPROVED' as const,
          version: 2,
          decision: { outcome: 'APPROVED' as const, decidedBy: 'Test Reviewer', decidedAt: '2026-09-20T10:00:00Z' },
        };
        return current;
      }),
    });
    const user = userEvent.setup();
    const { search } = renderWithServices(<QueuePage />, { accessRequests: client });

    await user.click(await screen.findByRole('link', { name: 'ar-3' }));
    expect(search()).toBe('selected=ar-3');
    const panel = await screen.findByRole('dialog', { name: 'Requests / ar-3' });
    expect(await within(panel).findByText('Needed for close.')).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Approve' }));
    await user.click(within(screen.getByRole('dialog', { name: 'Approve ar-3' })).getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(within(panel).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument());
    expect(within(panel).getAllByText('Approved').length).toBeGreaterThan(0);
    // The queue page refetched once after the decision, and nothing else is listed.
    expect(client.listRequests).toHaveBeenCalledTimes(2);
  });

  it('a cancelled request has no decision actions', async () => {
    const cancelled = makeRequest({ requestId: 'ar-4', status: 'CANCELLED' });
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [cancelled], page: 1, pageSize: 25, total: 1 })),
      getRequest: vi.fn(async () => cancelled),
    });
    renderWithServices(<QueuePage />, { accessRequests: client }, { url: '/requests?selected=ar-4' });
    const panel = await screen.findByRole('dialog', { name: 'Requests / ar-4' });
    await within(panel).findByText('Activity');
    expect(within(panel).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Deny' })).not.toBeInTheDocument();
  });

  it('clicking anywhere on a row opens its detail', async () => {
    const request = makeRequest({ requestId: 'ar-5', requester: { name: 'Row Clicker' } });
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [request], page: 1, pageSize: 10, total: 1 })),
      getRequest: vi.fn(async () => request),
    });
    const user = userEvent.setup();
    const { search } = renderWithServices(<QueuePage />, { accessRequests: client });
    await user.click(await screen.findByText('Row Clicker'));
    expect(search()).toBe('selected=ar-5');
    expect(await screen.findByRole('dialog', { name: 'Requests / ar-5' })).toBeInTheDocument();
  });

  describe('quick views', () => {
    it('the default queue is the "All pending" view', async () => {
      renderWithServices(<QueuePage />);
      const group = screen.getByRole('group', { name: 'Quick views' });
      expect(within(group).getByRole('button', { name: 'All pending' })).toHaveAttribute('aria-pressed', 'true');
      expect(within(group).getByRole('button', { name: 'SoD conflict' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('a view applies its filters on page 1 and becomes the active view', async () => {
      const user = userEvent.setup();
      const { search } = renderWithServices(<QueuePage />, {}, { url: '/requests?page=3&search=pay' });
      await user.click(screen.getByRole('button', { name: 'SoD conflict' }));
      expect(search()).toBe('riskFlag=SOD_CONFLICT');
      expect(screen.getByRole('button', { name: 'SoD conflict' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: 'All pending' })).toHaveAttribute('aria-pressed', 'false');
    });
  });
});
