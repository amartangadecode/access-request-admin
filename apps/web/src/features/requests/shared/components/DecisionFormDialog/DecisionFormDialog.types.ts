import type { ReactNode, RefObject } from 'react';

export interface DecisionFormDialogProps {
  title: ReactNode;
  description?: string;
  /** Shown above the field: the selected IDs, a conflict message, … */
  children?: ReactNode;

  justification: string;
  onJustificationChange: (value: string) => void;
  /** The justification field, e.g. to focus it after a validation error. */
  fieldRef?: RefObject<HTMLTextAreaElement | null>;
  fieldDescription: string;
  required: boolean;
  fieldError?: string;
  /** Freeze the draft without hiding it (e.g. the request was decided by someone else). */
  readOnly?: boolean;

  submitting: boolean;
  submitLabel: string;
  /** Why the last submit didn't land; shown as an alert above the field. */
  failure?: ReactNode;
  /** Only a Close button: nothing more can be submitted. */
  closeOnly?: boolean;
  onSubmit: () => void;
  onClose: () => void;
}
