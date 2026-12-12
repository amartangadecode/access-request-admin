import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Chip } from './Chip';

describe('Chip', () => {
  it('is a button named by its label and count', () => {
    render(<Chip label="Pending" count={20} />);
    expect(screen.getByRole('button', { name: 'Pending 20' })).toHaveAttribute('type', 'button');
  });

  it('reflects the pressed state', () => {
    const { rerender } = render(<Chip label="Pending" count={1} pressed={false} />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
    rerender(<Chip label="Pending" count={1} pressed />);
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('without a count it is named by its label alone', () => {
    render(<Chip label="Pending" />);
    expect(screen.getByRole('button', { name: 'Pending' })).toBeInTheDocument();
  });

  it('without a count, a tone shows as a decorative dot', () => {
    const { container } = render(<Chip label="SoD conflict" tone="danger" />);
    expect(container.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'SoD conflict' })).toBeInTheDocument();
  });

  it('activates with click and keyboard', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Chip label="Pending" count={1} onClick={onClick} />);
    await user.click(screen.getByRole('button'));
    screen.getByRole('button').focus();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('has no axe violations', async () => {
    const { container } = render(<Chip label="Pending" count={3} pressed tone="danger" />);
    await expectNoA11yViolations(container);
  });
});
