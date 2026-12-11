import { describe, expect, it } from 'vitest';
import { canSubmit, decisionReducer, initialDecisionState, type DecisionState } from './decisionReducer';

const reduce = (...actions: Parameters<typeof decisionReducer>[1][]) => actions.reduce(decisionReducer, initialDecisionState);

describe('decisionReducer', () => {
  it('starts editing with an empty draft', () => {
    expect(initialDecisionState).toEqual({ justification: '', phase: 'editing' });
  });

  it('editing updates the draft and clears a field error', () => {
    const state = reduce({ type: 'invalid', message: 'Required' }, { type: 'edit', justification: 'Because' });
    expect(state).toMatchObject({ justification: 'Because', fieldError: undefined });
  });

  it('submit moves to submitting and clears previous errors', () => {
    const state = reduce({ type: 'failed', message: 'Offline' }, { type: 'submit' });
    expect(state).toMatchObject({ phase: 'submitting', failure: undefined, fieldError: undefined });
  });

  it('a second submit while submitting is ignored (no double submit)', () => {
    const submitting = reduce({ type: 'submit' });
    expect(decisionReducer(submitting, { type: 'submit' })).toBe(submitting);
    expect(canSubmit(submitting)).toBe(false);
  });

  it('invalid (client validation or 422) returns to editing with the message, keeping the draft', () => {
    const state = reduce({ type: 'edit', justification: ' ' }, { type: 'submit' }, { type: 'invalid', message: 'Required' });
    expect(state).toEqual({ justification: ' ', phase: 'editing', fieldError: 'Required', failure: undefined });
  });

  it('a failure keeps the draft and allows retrying', () => {
    const state = reduce({ type: 'edit', justification: 'Draft' }, { type: 'submit' }, { type: 'failed', message: 'Offline' });
    expect(state).toMatchObject({ justification: 'Draft', phase: 'failed', failure: 'Offline' });
    expect(canSubmit(state)).toBe(true);
  });

  it('STALE_VERSION keeps the draft editable and allows resubmitting', () => {
    const state = reduce({ type: 'edit', justification: 'Draft' }, { type: 'submit' }, { type: 'conflict', kind: 'STALE_VERSION' });
    expect(state).toMatchObject({ phase: 'conflict', conflict: 'STALE_VERSION', justification: 'Draft' });
    expect(canSubmit(state)).toBe(true);
    expect(decisionReducer(state, { type: 'edit', justification: 'Revised' }).justification).toBe('Revised');
    expect(decisionReducer(state, { type: 'submit' })).toMatchObject({ phase: 'submitting', conflict: undefined });
  });

  it('ALREADY_DECIDED is final: the draft stays visible but cannot be edited or submitted', () => {
    const state = reduce({ type: 'edit', justification: 'Draft' }, { type: 'submit' }, { type: 'conflict', kind: 'ALREADY_DECIDED' });
    expect(state.justification).toBe('Draft');
    expect(canSubmit(state)).toBe(false);
    expect(decisionReducer(state, { type: 'edit', justification: 'x' })).toBe(state);
    expect(decisionReducer(state, { type: 'submit' })).toBe(state);
  });

  it('never mutates the previous state', () => {
    const before: DecisionState = { justification: 'a', phase: 'editing' };
    const frozen = Object.freeze({ ...before });
    expect(() => decisionReducer(frozen, { type: 'edit', justification: 'b' })).not.toThrow();
  });
});
