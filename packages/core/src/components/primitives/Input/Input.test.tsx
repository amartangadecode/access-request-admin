import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Input } from './Input';

describe('Input', () => {
  it('associates the visible label with the input', () => {
    render(<Input label="Name" />);
    expect(screen.getByLabelText('Name')).toBeInstanceOf(HTMLInputElement);
    expect(screen.getByText('Name')).toBeVisible();
  });

  it('keeps the accessible name when the label is visually hidden', () => {
    render(<Input label="Search" hideLabel type="search" />);
    expect(screen.getByRole('searchbox', { name: 'Search' })).toBeInTheDocument();
  });

  it('renders the icon hidden from assistive tech', () => {
    render(<Input label="Search" icon={<svg data-testid="icon" />} />);
    expect(screen.getByTestId('icon').parentElement).toHaveAttribute('aria-hidden', 'true');
  });

  it('respects a caller-provided id', () => {
    render(<Input label="Name" id="custom" />);
    expect(screen.getByLabelText('Name')).toHaveAttribute('id', 'custom');
  });

  it('gives each instance a unique id', () => {
    render(
      <>
        <Input label="First" />
        <Input label="Second" />
      </>,
    );
    expect(screen.getByLabelText('First').id).not.toBe(screen.getByLabelText('Second').id);
  });

  it('reports typing through onChange', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Input label="Name" onChange={(e) => onChange(e.target.value)} />);
    await user.type(screen.getByLabelText('Name'), 'ab');
    expect(onChange).toHaveBeenLastCalledWith('ab');
  });

  it('is reachable with Tab and skipped when disabled', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<Input label="Name" />);
    await user.tab();
    expect(screen.getByLabelText('Name')).toHaveFocus();
    rerender(<Input label="Name" disabled />);
    expect(screen.getByLabelText('Name')).toBeDisabled();
  });

  it('has no axe violations, with and without a visible label', async () => {
    const { container } = render(
      <>
        <Input label="Name" />
        <Input label="Search" hideLabel icon={<svg />} />
      </>,
    );
    await expectNoA11yViolations(container);
  });
});
