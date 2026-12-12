import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Spinner } from './Spinner';

describe('Spinner', () => {
  it('is a status announcing its label', () => {
    render(<Spinner label="Loading items" />);
    expect(screen.getByRole('status')).toHaveTextContent('Loading items');
  });

  it('hides the label visually by default and shows it with showLabel', () => {
    const { rerender } = render(<Spinner label="Loading items" />);
    expect(screen.getByText('Loading items').className).not.toBe('');
    rerender(<Spinner label="Loading items" showLabel />);
    expect(screen.getByText('Loading items').className).toBe('');
  });

  it('hides the drawing from assistive tech', () => {
    const { container } = render(<Spinner label="Loading" />);
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('can opt out of being a live region', () => {
    // biome-ignore lint/a11y/useValidAriaRole: testing the documented opt-out.
    render(<Spinner label="Loading" role={undefined} />);
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it.each(['sm', 'md', 'lg'] as const)('renders size %s', (size) => {
    render(<Spinner label="Loading" size={size} />);
    expect(screen.getByRole('status')).toHaveAttribute('data-size', size);
  });

  it.each(['end', 'below'] as const)('places a visible label %s', (position) => {
    render(<Spinner label="Loading" showLabel labelPosition={position} />);
    expect(screen.getByRole('status')).toHaveAttribute('data-label-position', position);
  });

  it('has no axe violations', async () => {
    const { container } = render(<Spinner label="Loading" showLabel />);
    await expectNoA11yViolations(container);
  });
});
