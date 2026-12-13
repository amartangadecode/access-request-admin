import type { ReactNode } from 'react';

export interface DecisionFormDialogProps {
  title: ReactNode;
  description?: string;
  /** Shown above the field: the selected IDs, a conflict message, … */
  children?: ReactNode;

  justification: string;
  onJustificationChange: (value: string) => void;
  fieldDescription: string;
  required: boolean;
  /** Shown under the field; the field takes focus whenever a new error appears. */
  fieldError?: string;

  submitting: boolean;
  /** The submit button's label; it reads "Try again" while there is a failure. */
  submitLabel: string;
  /** Why the last submit didn't land; shown as an alert above the field. */
  failure?: ReactNode;
  /** Nothing more can be submitted: only a Close button, and the draft stays visible but read-only. */
  closeOnly?: boolean;
  onSubmit: () => void;
  onClose: () => void;
}
