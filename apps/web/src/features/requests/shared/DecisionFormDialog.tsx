import { Button } from '@ping/core/primitives/Button';
import { Dialog } from '@ping/core/primitives/Dialog';
import { TextArea } from '@ping/core/primitives/TextArea';
import { useId, useRef, type FormEvent, type ReactNode, type RefObject } from 'react';
import styles from './DecisionFormDialog.module.css';

interface DecisionAlertProps {
  tone: 'danger' | 'warning';
  title?: string;
  children: ReactNode;
}

/** A message inside a decision dialog: why it wasn't saved, or what changed. */
export function DecisionAlert({ tone, title, children }: DecisionAlertProps) {
  return (
    <div className={styles.alert} data-tone={tone} role="alert">
      {title && <p className={styles.alertTitle}>{title}</p>}
      <p>{children}</p>
    </div>
  );
}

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

/**
 * The decision dialog's UI, shared by single and bulk decisions: title,
 * justification field, alerts, and Cancel / submit. Each flow keeps its own
 * rules and server calls and renders this.
 */
export function DecisionFormDialog(props: DecisionFormDialogProps) {
  const { title, description, children, submitting, closeOnly, failure, onClose } = props;
  const formId = useId();
  const ownFieldRef = useRef<HTMLTextAreaElement>(null);
  const fieldRef = props.fieldRef ?? ownFieldRef;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!submitting) props.onSubmit();
  };

  return (
    <Dialog
      open
      onClose={onClose}
      dismissible={!submitting}
      closeLabel="Close dialog"
      initialFocus={fieldRef}
      title={title}
      description={description}
      footer={
        closeOnly ? (
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        ) : (
          <>
            <Button onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form={formId} disabled={submitting} aria-busy={submitting}>
              {props.submitLabel}
            </Button>
          </>
        )
      }
    >
      <form id={formId} className={styles.form} onSubmit={submit} noValidate>
        {children}
        {failure}
        <TextArea
          ref={fieldRef}
          label={props.required ? 'Justification (required)' : 'Justification (optional)'}
          description={props.fieldDescription}
          value={props.justification}
          onChange={(e) => props.onJustificationChange(e.target.value)}
          error={props.fieldError}
          readOnly={props.readOnly || submitting}
          aria-required={props.required}
          rows={4}
        />
      </form>
    </Dialog>
  );
}
