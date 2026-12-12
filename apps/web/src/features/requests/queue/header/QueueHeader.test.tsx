import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { fakeClient, renderWithServices } from '../../../../../test/fixtures';
import { QueueHeader } from './QueueHeader';

const counting = () =>
  fakeClient({
    listRequests: vi.fn(async (q: { riskFlag?: string }) => ({
      items: [],
      page: 1,
      pageSize: 1,
      total: q.riskFlag === 'SOD_CONFLICT' ? 4 : q.riskFlag ? 0 : 20,
    })),
  });

describe('QueueHeader', () => {
  it('shows the page title and loads its own counts with pageSize=1 queries', async () => {
    const client = counting();
    renderWithServices(<QueueHeader filters={{ status: 'PENDING' }} onSelect={() => {}} />, { accessRequests: client });
    expect(screen.getByRole('heading', { level: 1, name: 'Access requests' })).toBeInTheDocument();
    const group = screen.getByRole('group', { name: 'Queue overview' });
    expect(await within(group).findByRole('button', { name: 'Pending 20' })).toBeInTheDocument();
    expect(within(group).getByRole('button', { name: 'SoD conflict 4' })).toBeInTheDocument();
    expect(client.listRequests).toHaveBeenCalledWith({ status: 'PENDING', riskFlag: undefined, pageSize: 1 }, expect.anything());
    expect(client.listRequests).toHaveBeenCalledWith({ status: 'PENDING', riskFlag: 'SOD_CONFLICT', pageSize: 1 }, expect.anything());
  });

  it('emits the chosen chip’s filters through onSelect', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    renderWithServices(<QueueHeader filters={{}} onSelect={onSelect} />, { accessRequests: counting() });
    await user.click(await screen.findByRole('button', { name: 'SoD conflict 4' }));
    expect(onSelect).toHaveBeenCalledWith({ status: 'PENDING', riskFlag: 'SOD_CONFLICT' });
    await user.click(screen.getByRole('button', { name: 'Pending 20' }));
    expect(onSelect).toHaveBeenLastCalledWith({ status: 'PENDING' });
  });

  it('marks the chip matching exactly the current filters as pressed', async () => {
    renderWithServices(<QueueHeader filters={{ status: 'PENDING', riskFlag: 'SOD_CONFLICT' }} onSelect={() => {}} />, {
      accessRequests: counting(),
    });
    expect(await screen.findByRole('button', { name: 'SoD conflict 4' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Pending 20' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('a search or other filter on top means no chip is pressed', async () => {
    renderWithServices(<QueueHeader filters={{ status: 'PENDING', search: 'pay' }} onSelect={() => {}} />, { accessRequests: counting() });
    expect(await screen.findByRole('button', { name: 'Pending 20' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('chips still work as filters when the counts fail to load', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    const client = fakeClient({ listRequests: vi.fn(async () => Promise.reject(new Error('down'))) });
    renderWithServices(<QueueHeader filters={{}} onSelect={onSelect} />, { accessRequests: client });
    await user.click(await screen.findByRole('button', { name: 'Pending –' }));
    expect(onSelect).toHaveBeenCalledWith({ status: 'PENDING' });
  });
});
