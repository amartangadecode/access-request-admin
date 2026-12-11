import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Avatar } from './Avatar';

describe('Avatar', () => {
  it('shows the initials, hidden from assistive tech', () => {
    render(<Avatar name="Jordan Lee" />);
    expect(screen.getByText('JL')).toHaveAttribute('aria-hidden', 'true');
  });

  it.each(['sm', 'md'] as const)('renders size %s', (size) => {
    render(<Avatar name="Jordan Lee" size={size} />);
    expect(screen.getByText('JL')).toHaveAttribute('data-size', size);
  });
});
