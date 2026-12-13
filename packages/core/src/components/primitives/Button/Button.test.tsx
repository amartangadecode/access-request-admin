import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { expectNoA11yViolations } from '../../../../test/axe';
import { Button } from './Button';

describe('Button', () => {
  it('defaults to type="button" so it never submits a form', async () => {
    const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
    render(
      <form onSubmit={(e) => onSubmit(e.nativeEvent as SubmitEvent)}>
        <Button>Plain</Button>
      </form>,
    );
    expect(screen.getByRole('button')).toHaveAttribute('type', 'button');
    await userEvent.click(screen.getByRole('button'));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('can still be a submit button when asked', () => {
    render(<Button type="submit">Save</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
  });

  it.each([
    [undefined, 'secondary'],
    ['primary', 'primary'],
    ['secondary', 'secondary'],
  ] as const)('variant %s renders as %s', (variant, expected) => {
    render(<Button variant={variant}>Go</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('data-variant', expected);
  });

  it.each(['{Enter}', '[Space]'])('activates with %s', async (key) => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(<Button onClick={onClick}>Go</Button>);
    await user.tab();
    await user.keyboard(key);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('does not fire or take focus when disabled', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button onClick={onClick} disabled>
        Go
      </Button>,
    );
    await user.click(screen.getByRole('button'));
    await user.tab();
    expect(onClick).not.toHaveBeenCalled();
    expect(screen.getByRole('button')).not.toHaveFocus();
  });

  it('passes native attributes through', () => {
    render(
      <Button aria-describedby="hint" data-testid="btn">
        Go
      </Button>,
    );
    expect(screen.getByTestId('btn')).toHaveAttribute('aria-describedby', 'hint');
  });

  it('loading: disabled and busy, keeping its accessible name', async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button variant="primary" loading onClick={onClick}>
        Approve 3
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Approve 3' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('has no axe violations', async () => {
    const { container } = render(<Button variant="primary">Go</Button>);
    await expectNoA11yViolations(container);
  });
});
