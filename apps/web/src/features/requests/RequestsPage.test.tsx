import { memoryStorage } from '@ara/core/hooks';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { fakeClient, makeRequest, renderWithServices } from '../../../test/fixtures';
import { RequestsPage } from './RequestsPage';

describe('RequestsPage', () => {
  it('loads pending requests, most urgent first, 10 per page by default', async () => {
    const client = fakeClient({ listRequests: vi.fn(async () => ({ items: [makeRequest({ requestId: 'ar-1' })], page: 1, pageSize: 25, total: 1 })) });
    renderWithServices(<RequestsPage />, { accessRequests: client });
    expect(await screen.findByRole('link', { name: 'ar-1' })).toBeInTheDocument();
    expect(client.listRequests).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'PENDING', sortBy: 'dueDate', sortDir: 'asc', page: 1, pageSize: 10 }),
      expect.anything(),
    );
  });

  it('shows "—" for missing optional fields and renders unknown risk flags', async () => {
    const odd = makeRequest({ requestId: 'ar-2', requester: { name: 'Bot' }, resource: { name: 'X' }, dueDate: undefined, riskFlags: ['BRAND_NEW_FLAG'] });
    const client = fakeClient({ listRequests: vi.fn(async () => ({ items: [odd], page: 1, pageSize: 25, total: 1 })) });
    renderWithServices(<RequestsPage />, { accessRequests: client });
    const row = (await screen.findByRole('link', { name: 'ar-2' })).closest('tr')!;
    expect(within(row).getAllByText('—').length).toBeGreaterThan(0);
    expect(within(row).getByText('Brand new flag')).toBeInTheDocument();
  });

  it('opening a request shows its detail; a decision refreshes the queue', async () => {
    const request = makeRequest({ requestId: 'ar-3', requesterJustification: 'Needed for close.' });
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [request], page: 1, pageSize: 25, total: 1 })),
      getRequest: vi.fn(async () => request),
      decide: vi.fn(async () => ({ ...request, status: 'APPROVED' as const, version: 2, decision: { outcome: 'APPROVED' as const, decidedBy: 'Test Reviewer', decidedAt: '2026-09-20T10:00:00Z' } })),
    });
    const storage = memoryStorage();
    const user = userEvent.setup();
    renderWithServices(<RequestsPage />, { accessRequests: client, queryStorage: storage });

    await user.click(await screen.findByRole('link', { name: 'ar-3' }));
    expect(storage.get()).toBe('selected=ar-3');
    const panel = await screen.findByRole('complementary', { name: 'ar-3' });
    expect(await within(panel).findByText('Needed for close.')).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Approve' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Approve' }));
    await waitFor(() => expect(within(panel).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument());
    expect(within(panel).getAllByText('Approved').length).toBeGreaterThan(0);
    // The queue page refetched once after the decision (overview count calls use pageSize 1)…
    const pageCalls = client.listRequests.mock.calls.filter(([q]) => (q as { pageSize?: number }).pageSize !== 1);
    expect(pageCalls).toHaveLength(2);
    // …and the overview counts refreshed too.
    const countCalls = client.listRequests.mock.calls.filter(([q]) => (q as { pageSize?: number }).pageSize === 1);
    expect(countCalls.length).toBeGreaterThan(5);
  });

  it('a cancelled request has no decision actions', async () => {
    const cancelled = makeRequest({ requestId: 'ar-4', status: 'CANCELLED' });
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [cancelled], page: 1, pageSize: 25, total: 1 })),
      getRequest: vi.fn(async () => cancelled),
    });
    renderWithServices(<RequestsPage />, { accessRequests: client, queryStorage: memoryStorage('selected=ar-4') });
    const panel = await screen.findByRole('complementary', { name: 'ar-4' });
    await within(panel).findByText('Audit trail');
    expect(within(panel).queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Deny' })).not.toBeInTheDocument();
  });

  it('clicking anywhere on a row opens its detail', async () => {
    const request = makeRequest({ requestId: 'ar-5', requester: { name: 'Row Clicker' } });
    const client = fakeClient({
      listRequests: vi.fn(async () => ({ items: [request], page: 1, pageSize: 10, total: 1 })),
      getRequest: vi.fn(async () => request),
    });
    const storage = memoryStorage();
    const user = userEvent.setup();
    renderWithServices(<RequestsPage />, { accessRequests: client, queryStorage: storage });
    await user.click(await screen.findByText('Row Clicker'));
    expect(storage.get()).toBe('selected=ar-5');
    expect(await screen.findByRole('complementary', { name: 'ar-5' })).toBeInTheDocument();
  });

  describe('queue overview', () => {
    const counting = () =>
      fakeClient({
        listRequests: vi.fn(async (query: { pageSize?: number; riskFlag?: string }) => {
          if (query.pageSize === 1) return { items: [], page: 1, pageSize: 1, total: query.riskFlag === 'SOD_CONFLICT' ? 4 : query.riskFlag ? 0 : 20 };
          return { items: [], page: 1, pageSize: 10, total: 0 };
        }),
      });

    it('shows pending and per-risk counts from pageSize=1 queries, using only contract filters', async () => {
      const client = counting();
      renderWithServices(<RequestsPage />, { accessRequests: client });
      const group = screen.getByRole('group', { name: 'Queue overview' });
      expect(await within(group).findByRole('button', { name: 'Pending 20' })).toHaveAttribute('aria-pressed', 'true');
      expect(within(group).getByRole('button', { name: 'SoD conflict 4' })).toHaveAttribute('aria-pressed', 'false');
      expect(client.listRequests).toHaveBeenCalledWith({ status: 'PENDING', riskFlag: 'SOD_CONFLICT', pageSize: 1 }, expect.anything());
    });

    it('a chip applies its filters on page 1 and becomes the active view', async () => {
      const storage = memoryStorage('page=3&search=pay');
      const user = userEvent.setup();
      renderWithServices(<RequestsPage />, { accessRequests: counting(), queryStorage: storage });
      await user.click(await screen.findByRole('button', { name: 'SoD conflict 4' }));
      expect(storage.get()).toBe('riskFlag=SOD_CONFLICT');
      expect(screen.getByRole('button', { name: 'SoD conflict 4' })).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByRole('button', { name: 'Pending 20' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('chips still work as filters when the counts fail to load', async () => {
      const client = fakeClient({
        listRequests: vi.fn(async (query: { pageSize?: number }) => {
          if (query.pageSize === 1) throw new Error('down');
          return { items: [], page: 1, pageSize: 10, total: 0 };
        }),
      });
      renderWithServices(<RequestsPage />, { accessRequests: client });
      expect(await screen.findByRole('button', { name: 'Pending –' })).toBeEnabled();
    });
  });
});
