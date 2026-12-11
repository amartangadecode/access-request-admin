/**
 * State of the decision dialog. The async work (calling the API, refetching
 * on conflict) lives in the component; this reducer only decides what the
 * dialog shows, so every transition is testable without a network.
 */
export type ConflictKind = 'ALREADY_DECIDED' | 'STALE_VERSION';

export interface DecisionState {
  /** The reviewer's draft; never cleared by a failure or conflict. */
  justification: string;
  phase: 'editing' | 'submitting' | 'conflict' | 'failed';
  /** Validation message under the field (client-side or a server 422). */
  fieldError?: string;
  conflict?: ConflictKind;
  /** Why the last submit didn't land (network, unexpected response). */
  failure?: string;
}

export type DecisionAction =
  | { type: 'edit'; justification: string }
  | { type: 'invalid'; message: string }
  | { type: 'submit' }
  | { type: 'conflict'; kind: ConflictKind }
  | { type: 'failed'; message: string };

export const initialDecisionState: DecisionState = { justification: '', phase: 'editing' };

/** True when the dialog may send a request in this state. */
export const canSubmit = (state: DecisionState): boolean =>
  state.phase !== 'submitting' && state.conflict !== 'ALREADY_DECIDED';

export function decisionReducer(state: DecisionState, action: DecisionAction): DecisionState {
  switch (action.type) {
    case 'edit':
      // A decided request is final: the draft stays visible but frozen.
      if (state.conflict === 'ALREADY_DECIDED') return state;
      return { ...state, justification: action.justification, fieldError: undefined };
    case 'invalid':
      return { ...state, phase: 'editing', fieldError: action.message, failure: undefined };
    case 'submit':
      if (!canSubmit(state)) return state;
      return { ...state, phase: 'submitting', fieldError: undefined, failure: undefined, conflict: undefined };
    case 'conflict':
      return { ...state, phase: 'conflict', conflict: action.kind };
    case 'failed':
      return { ...state, phase: 'failed', failure: action.message };
  }
}
