import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { TextArea } from './TextArea';

describe('TextArea', () => {
  it('is labelled and described by its help text', () => {
    render(<TextArea label="Justification" description="Part of the audit record." />);
    expect(screen.getByRole('textbox', { name: 'Justification' })).toHaveAccessibleDescription('Part of the audit record.');
  });

  it('marks itself invalid and is described by the error', () => {
    render(<TextArea label="Justification" description="Help" error="Required" />);
    const field = screen.getByRole('textbox');
    expect(field).toHaveAttribute('aria-invalid', 'true');
    expect(field).toHaveAccessibleDescription('Help Required');
  });

  it('is not invalid without an error', () => {
    render(<TextArea label="Justification" />);
    expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
  });

  it('has no axe violations with an error', async () => {
    const { container } = render(<TextArea label="Justification" error="Required" />);
    await expectNoA11yViolations(container);
  });
});
