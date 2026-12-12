import type { AccessRequest, DecisionValue } from '@ping/api-client/access-requests';
import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { apiError, deferred, fakeClient, makeRequest, renderWithServices } from '../../../../../../test/fixtures';
import { DecisionDialog } from './DecisionDialog';

/** Mirrors how the panel owns the record: refresh replaces it, so the dialog sees the new version. */
function Harness(props: { initial: AccessRequest; decision: DecisionValue; latest?: AccessRequest; onDecided?: (r: AccessRequest) => void; onClose?: () => void }) {
  const [request, setRequest] = useState(props.initial);
  return (
    <DecisionDialog
      request={request}
      decision={props.decision}
      onClose={props.onClose ?? (() => {})}
      onDecided={props.onDecided ?? (() => {})}
      refresh={async () => {
        if (props.latest) setRequest(props.latest);
        return props.latest;
      }}
    />
  );
}

function setup(opts: { request?: AccessRequest; decision?: DecisionValue; latest?: AccessRequest; decide?: (...args: never[]) => unknown } = {}) {
  const request = opts.request ?? makeRequest({ requestId: 'ar-1' });
  const client = fakeClient(opts.decide ? { decide: opts.decide } : {});
  const onDecided = vi.fn();
  const onClose = vi.fn();
  const user = userEvent.setup();
  renderWithServices(
    <Harness initial={request} decision={opts.decision ?? 'DENY'} latest={opts.latest} onDecided={onDecided} onClose={onClose} />,
    { accessRequests: client },
  );
  const field = () => screen.getByRole('textbox');
  const submitButton = () => screen.getByRole('button', { name: opts.decision === 'APPROVE' ? 'Approve' : /Deny|Try again/ });
  return { user, client, onDecided, onClose, field, submitButton, request };
}

describe('DecisionDialog: validation mirrors the server', () => {
  it('denying without a justification is blocked inline, without calling the API, and focuses the field', async () => {
    const { user, client, field, submitButton } = setup({ decision: 'DENY' });
    await user.click(submitButton());
    expect(client.decide).not.toHaveBeenCalled();
    expect(field()).toHaveAttribute('aria-invalid', 'true');
    expect(field()).toHaveAccessibleDescription(/required to deny/i);
    expect(field()).toHaveFocus();
  });

  it('a whitespace-only justification counts as none', async () => {
    const { user, client, field, submitButton } = setup({ decision: 'DENY' });
    await user.type(field(), '   ');
    await user.click(submitButton());
    expect(client.decide).not.toHaveBeenCalled();
  });

  it('approving a risk-flagged request without a justification is blocked', async () => {
    const { user, client, submitButton } = setup({ decision: 'APPROVE', request: makeRequest({ riskFlags: ['SOD_CONFLICT'] }) });
    await user.click(submitButton());
    expect(client.decide).not.toHaveBeenCalled();
    expect(screen.getByText(/risk-flagged/i)).toBeInTheDocument();
  });

  it('labels the field required or optional by the same rule', () => {
    setup({ decision: 'APPROVE' });
    expect(screen.getByRole('textbox', { name: 'Justification (optional)' })).toBeInTheDocument();
  });

  it('approving an unflagged request without a justification is sent, with the current version and actor', async () => {
    const decide = vi.fn(async () => makeRequest({ status: 'APPROVED', version: 4 }));
    const { user, submitButton } = setup({ decision: 'APPROVE', request: makeRequest({ requestId: 'ar-9', version: 3 }), decide });
    await user.click(submitButton());
    expect(decide).toHaveBeenCalledWith('ar-9', { decision: 'APPROVE', justification: undefined, version: 3 }, { actor: 'Test Reviewer' });
  });

  it('typing clears the field error', async () => {
    const { user, field, submitButton } = setup({ decision: 'DENY' });
    await user.click(submitButton());
    await user.type(field(), 'x');
    expect(field()).not.toHaveAttribute('aria-invalid');
  });
});

describe('DecisionDialog: submitting', () => {
  it('sends the trimmed justification and reports the server record on 200', async () => {
    const updated = makeRequest({ requestId: 'ar-1', status: 'DENIED', version: 2 });
    const decide = vi.fn(async () => updated);
    const { user, field, submitButton, onDecided } = setup({ decide });
    await user.type(field(), '  No business need  ');
    await user.click(submitButton());
    expect((decide.mock.calls[0] as unknown[])[1]).toMatchObject({ justification: 'No business need' });
    expect(onDecided).toHaveBeenCalledWith(updated);
  });

  it('does not report a decision before the server confirms it', async () => {
    const pending = deferred<AccessRequest>();
    const { user, field, submitButton, onDecided } = setup({ decide: vi.fn(() => pending.promise) });
    await user.type(field(), 'Reason');
    await user.click(submitButton());
    expect(onDecided).not.toHaveBeenCalled();
    await act(async () => pending.resolve(makeRequest({ status: 'DENIED' })));
    expect(onDecided).toHaveBeenCalledTimes(1);
  });

  it('cannot be submitted twice while a request is in flight', async () => {
    const pending = deferred<AccessRequest>();
    const decide = vi.fn(() => pending.promise);
    const { user, field, submitButton } = setup({ decide });
    await user.type(field(), 'Reason');
    await user.click(submitButton());
    expect(submitButton()).toBeDisabled();
    expect(submitButton()).toHaveAttribute('aria-busy', 'true');
    await user.click(submitButton());
    expect(decide).toHaveBeenCalledTimes(1);
  });

  it('cannot be dismissed while submitting', async () => {
    const pending = deferred<AccessRequest>();
    const { user, field, submitButton } = setup({ decide: vi.fn(() => pending.promise) });
    await user.type(field(), 'Reason');
    await user.click(submitButton());
    expect(screen.getByRole('button', { name: 'Close dialog' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled();
  });
});

describe('DecisionDialog: server errors are first-class', () => {
  it('422 shows the server message under the field and focuses it, keeping the draft', async () => {
    const decide = vi.fn(async () => {
      throw apiError('JUSTIFICATION_REQUIRED', 422, 'A justification is required to approve a risk-flagged request.');
    });
    const { user, field, submitButton } = setup({ decision: 'APPROVE', decide });
    await user.click(submitButton());
    expect(field()).toHaveAccessibleDescription(/risk-flagged/);
    expect(field()).toHaveFocus();
  });

  it('409 ALREADY_DECIDED refetches, says who decided and when, keeps the draft read-only and offers only Close', async () => {
    const latest = makeRequest({
      requestId: 'ar-1',
      status: 'APPROVED',
      version: 2,
      decision: { outcome: 'APPROVED', decidedBy: 'M. Smith', decidedAt: '2026-09-20T10:00:00Z' },
    });
    const { user, field, submitButton } = setup({ latest, decide: vi.fn(async () => Promise.reject(apiError('ALREADY_DECIDED', 409))) });
    await user.type(field(), 'My reasoning');
    await user.click(submitButton());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Your decision was not saved.');
    expect(alert).toHaveTextContent(/M\. Smith already approved this request/);
    expect(field()).toHaveValue('My reasoning');
    expect(field()).toHaveAttribute('readonly');
    expect(screen.queryByRole('button', { name: 'Deny' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Close' }).length).toBeGreaterThan(0);
  });

  it('409 STALE_VERSION refetches, keeps the draft, and resubmits with the new version in one click', async () => {
    const latest = makeRequest({ requestId: 'ar-1', version: 2 });
    const decide = vi
      .fn()
      .mockRejectedValueOnce(apiError('STALE_VERSION', 409))
      .mockResolvedValueOnce(makeRequest({ requestId: 'ar-1', status: 'DENIED', version: 3 }));
    const { user, field, submitButton, onDecided } = setup({ latest, decide });
    await user.type(field(), 'Draft');
    await user.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(/changed while you were reviewing/);
    expect(field()).toHaveValue('Draft');
    await user.click(submitButton());
    expect(decide.mock.calls[1]![1]).toEqual({ decision: 'DENY', justification: 'Draft', version: 2 });
    expect(onDecided).toHaveBeenCalled();
  });

  it('409 STALE_VERSION whose refetch shows the request is now decided is treated as already decided', async () => {
    const latest = makeRequest({ status: 'CANCELLED', version: 2 });
    const { user, field, submitButton } = setup({ latest, decide: vi.fn(async () => Promise.reject(apiError('STALE_VERSION', 409))) });
    await user.type(field(), 'Draft');
    await user.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent(/cancelled and can no longer be decided/);
  });

  it('a network failure says it was not saved, keeps the draft, and retries', async () => {
    const decide = vi
      .fn()
      .mockRejectedValueOnce(apiError('NETWORK'))
      .mockResolvedValueOnce(makeRequest({ status: 'DENIED' }));
    const { user, field, submitButton, onDecided } = setup({ decide });
    await user.type(field(), 'Draft');
    await user.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('Your decision was not saved.');
    expect(field()).toHaveValue('Draft');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(decide).toHaveBeenCalledTimes(2);
    expect(onDecided).toHaveBeenCalled();
  });

  it('a 404 explains the request is gone', async () => {
    const { user, field, submitButton } = setup({ decide: vi.fn(async () => Promise.reject(apiError('NOT_FOUND', 404))) });
    await user.type(field(), 'Draft');
    await user.click(submitButton());
    expect(await screen.findByRole('alert')).toHaveTextContent('no longer exists');
  });
});
