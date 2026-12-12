import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Select } from './Select';

const options = [
  { value: '', label: 'All' },
  { value: 'OPEN', label: 'Open' },
  { value: 'CLOSED', label: 'Closed' },
];

describe('Select', () => {
  it('associates the label with the select', () => {
    render(<Select label="State" options={options} />);
    expect(screen.getByRole('combobox', { name: 'State' })).toBeInTheDocument();
  });

  it('keeps the accessible name when the label is visually hidden', () => {
    render(<Select label="State" hideLabel options={options} />);
    expect(screen.getByRole('combobox', { name: 'State' })).toBeInTheDocument();
  });

  it('renders exactly the given options, in order', () => {
    render(<Select label="State" options={options} />);
    expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['All', 'Open', 'Closed']);
  });

  it('reports the chosen value through onChange', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(<Select label="State" options={options} onChange={(e) => onChange(e.target.value)} />);
    await user.selectOptions(screen.getByRole('combobox'), 'Closed');
    expect(onChange).toHaveBeenCalledWith('CLOSED');
  });

  it('reflects a controlled value', () => {
    render(<Select label="State" options={options} value="OPEN" onChange={() => {}} />);
    expect(screen.getByRole('combobox')).toHaveValue('OPEN');
  });

  it('is reachable with Tab', async () => {
    const user = userEvent.setup();
    render(<Select label="State" options={options} />);
    await user.tab();
    expect(screen.getByRole('combobox')).toHaveFocus();
  });

  it('hides the decorative chevron from assistive tech', () => {
    const { container } = render(<Select label="State" options={options} />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('has no axe violations', async () => {
    const { container } = render(<Select label="State" options={options} />);
    await expectNoA11yViolations(container);
  });
});
