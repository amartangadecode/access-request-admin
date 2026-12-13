import type { BulkDecisionResponse } from '@ping/api-client/access-requests';
import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { apiError, deferred, fakeClient, makeRequest, renderWithServices } from '../../../../../../test/fixtures';
import { QueuePage } from '../../QueuePage';

const a = makeRequest({ requestId: 'ar-a', version: 1 });
const b = makeRequest({ requestId: 'ar-b', version: 3, riskFlags: ['SOD_CONFLICT'] });
const done = makeRequest({ requestId: 'ar-done', status: 'APPROVED', version: 2 });

function setup(bulkDecide: (...args: never[]) => unknown = vi.fn()) {
  const listRequests = vi.fn(async (q: { pageSize?: number }) =>
    q.pageSize === 1 ? { items: [], page: 1, pageSize: 1, total: 0 } : { items: [a, b, done], page: 1, pageSize: 10, total: 3 },
  );
  const client = fakeClient({ listRequests, bulkDecide });
  const user = userEvent.setup();
  renderWithServices(<QueuePage />, { accessRequests: client });
  const check = (id: string) => screen.findByRole('checkbox', { name: `Select ${id}` });
  const pageCalls = () => listRequests.mock.calls.filter(([q]) => q.pageSize !== 1).length;
  const statusOf = (id: string) =>
    within(screen.getByRole('link', { name: id }).closest('tr')!)
      .getAllByRole('cell')
      .at(-1)!;
  return { user, client, check, pageCalls, statusOf };
}

describe('bulk decisions', () => {
  it('only pending rows are selectable; selecting shows the bulk bar with the count', async () => {
    const { user, check } = setup();
    expect(await check('ar-done')).toBeDisabled();
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).not.toBeInTheDocument();
    await user.click(await check('ar-a'));
    await user.click(await check('ar-b'));
    const bar = screen.getByRole('region', { name: 'Bulk actions' });
    expect(bar).toHaveTextContent('2 selected');
  });

  it('a justification is required to bulk-approve when any selected row is flagged; blocked without an API call', async () => {
    const bulkDecide = vi.fn();
    const { user, check } = setup(bulkDecide);
    await user.click(await check('ar-a'));
    await user.click(await check('ar-b'));
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Approve' }));
    const dialog = screen.getByRole('dialog', { name: 'Approve 2 requests' });
    await user.click(within(dialog).getByRole('button', { name: 'Approve 2' }));
    expect(bulkDecide).not.toHaveBeenCalled();
    expect(within(dialog).getByRole('textbox')).toHaveAccessibleDescription(/1 of the selected requests is risk-flagged/);
  });

  it('sends each item with its version, then shows per-item results', async () => {
    const pending = deferred<BulkDecisionResponse>();
    const bulkDecide = vi.fn(() => pending.promise);
    const { user, check, pageCalls } = setup(bulkDecide);
    await user.click(await check('ar-a'));
    await user.click(await check('ar-b'));
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Approve' }));
    const dialog = screen.getByRole('dialog', { name: 'Approve 2 requests' });
    await user.type(within(dialog).getByRole('textbox'), 'Quarterly cleanup');
    await user.click(within(dialog).getByRole('button', { name: 'Approve 2' }));

    expect(bulkDecide).toHaveBeenCalledWith({
      decision: 'APPROVE',
      justification: 'Quarterly cleanup',
      items: [
        { requestId: 'ar-a', version: 1 },
        { requestId: 'ar-b', version: 3 },
      ],
    });

    const before = pageCalls();
    await act(async () =>
      pending.resolve({
        results: [
          { requestId: 'ar-a', outcome: 'SUCCESS' },
          { requestId: 'ar-b', outcome: 'FAILED', reason: 'ALREADY_DECIDED' },
        ],
      }),
    );
    const results = screen.getByRole('dialog', { name: 'Approve: results' });
    expect(within(results).getByRole('status')).toHaveTextContent('1 of 2 approved.');
    expect(within(results).getByText(/Already decided/)).toBeInTheDocument();
    // Each result says what it is about and, for failures, why.
    const approved = within(results).getByRole('region', { name: 'Approved (1)' });
    expect(within(approved).getByText('ar-a')).toBeInTheDocument();
    const notApproved = within(results).getByRole('region', { name: 'Not approved (1)' });
    expect(within(notApproved).getByText('ar-b')).toBeInTheDocument();
    expect(within(notApproved).getByText(/Already decided/)).toBeInTheDocument();
    expect(pageCalls()).toBeGreaterThan(before);
  });

  it('failed items stay selected for a retry', async () => {
    const bulkDecide = vi.fn(async () => ({
      results: [
        { requestId: 'ar-a', outcome: 'SUCCESS' as const },
        { requestId: 'ar-b', outcome: 'FAILED' as const, reason: 'STALE_VERSION' as const },
      ],
    }));
    const { user, check } = setup(bulkDecide);
    await user.click(await check('ar-a'));
    await user.click(await check('ar-b'));
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Deny' }));
    const dialog = screen.getByRole('dialog', { name: 'Deny 2 requests' });
    await user.type(within(dialog).getByRole('textbox'), 'No longer needed');
    await user.click(within(dialog).getByRole('button', { name: 'Deny 2' }));
    await user.click(await screen.findByRole('button', { name: 'Close' }));
    expect(await check('ar-b')).toBeChecked();
  });

  it('a network failure saves nothing, keeps the draft and offers Try again', async () => {
    const pending = deferred<BulkDecisionResponse>();
    const { user, check, statusOf } = setup(vi.fn(() => pending.promise));
    await user.click(await check('ar-a'));
    await user.click(within(screen.getByRole('region', { name: 'Bulk actions' })).getByRole('button', { name: 'Deny' }));
    const dialog = screen.getByRole('dialog', { name: 'Deny 1 request' });
    await user.type(within(dialog).getByRole('textbox'), 'Draft');
    await user.click(within(dialog).getByRole('button', { name: 'Deny 1' }));
    await act(async () => pending.reject(apiError('NETWORK')));
    // The mutation's error state arrives on the next tick.
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Nothing was saved');
    expect(statusOf('ar-a')).toHaveTextContent('Pending');
    expect(within(dialog).getByRole('textbox')).toHaveValue('Draft');
    expect(within(dialog).getByRole('button', { name: 'Try again' })).toBeEnabled();
  });

  it('changing filters clears the selection, so nothing off-screen is acted on', async () => {
    const { user, check } = setup();
    await user.click(await check('ar-a'));
    expect(screen.getByRole('region', { name: 'Bulk actions' })).toBeInTheDocument();
    await user.selectOptions(screen.getByRole('combobox', { name: 'Type' }), 'REVOKE');
    expect(screen.queryByRole('region', { name: 'Bulk actions' })).not.toBeInTheDocument();
  });
});
