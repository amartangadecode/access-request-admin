import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './Badge';

describe('Badge', () => {
  it('renders its text with the tone as data, defaulting to neutral', () => {
    const { rerender } = render(<Badge>Pending</Badge>);
    expect(screen.getByText('Pending')).toHaveAttribute('data-tone', 'neutral');
    rerender(<Badge tone="danger">Denied</Badge>);
    expect(screen.getByText('Denied')).toHaveAttribute('data-tone', 'danger');
  });

  it('passes native attributes through', () => {
    render(<Badge title="Separation of duties">SoD</Badge>);
    expect(screen.getByText('SoD')).toHaveAttribute('title', 'Separation of duties');
  });
});
