import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { VisuallyHidden } from './VisuallyHidden';

describe('VisuallyHidden', () => {
  it('stays in the accessibility tree: it names the element it sits in', () => {
    render(
      <button type="button">
        <span aria-hidden="true">×</span>
        <VisuallyHidden>Close</VisuallyHidden>
      </button>,
    );
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('passes props through, e.g. a live region', () => {
    render(<VisuallyHidden role="status">Saved.</VisuallyHidden>);
    expect(screen.getByRole('status')).toHaveTextContent('Saved.');
  });

  it('has no axe violations', async () => {
    const { container } = render(<VisuallyHidden>Only for screen readers</VisuallyHidden>);
    await expectNoA11yViolations(container);
  });
});
