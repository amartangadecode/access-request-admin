import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithServices } from '../../../../../../test/fixtures';
import { QueueHeader } from './QueueHeader';

describe('QueueHeader', () => {
  it('shows the page title and the quick views, without fetching anything', () => {
    renderWithServices(<QueueHeader filters={{ status: 'PENDING' }} onSelect={() => {}} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Access requests' })).toBeInTheDocument();
    const views = within(screen.getByRole('group', { name: 'Quick views' })).getAllByRole('button');
    expect(views.map((v) => v.textContent)).toEqual(['All pending', 'SoD conflict', 'Privileged', 'Dormant 90d', 'New requester']);
  });

  it('emits the chosen view’s filters through onSelect', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    renderWithServices(<QueueHeader filters={{}} onSelect={onSelect} />);
    await user.click(screen.getByRole('button', { name: 'SoD conflict' }));
    expect(onSelect).toHaveBeenCalledWith({ status: 'PENDING', riskFlag: 'SOD_CONFLICT' });
    await user.click(screen.getByRole('button', { name: 'All pending' }));
    expect(onSelect).toHaveBeenLastCalledWith({ status: 'PENDING' });
  });

  it('marks the view matching exactly the current filters as active', () => {
    renderWithServices(<QueueHeader filters={{ status: 'PENDING', riskFlag: 'SOD_CONFLICT' }} onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: 'SoD conflict' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'All pending' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('a search or other filter on top means no view is active', () => {
    renderWithServices(<QueueHeader filters={{ status: 'PENDING', search: 'pay' }} onSelect={() => {}} />);
    expect(screen.getByRole('button', { name: 'All pending' })).toHaveAttribute('aria-pressed', 'false');
  });
});
