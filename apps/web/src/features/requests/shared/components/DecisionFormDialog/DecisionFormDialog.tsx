import { Button } from '@ping/core/primitives/Button';
import { Dialog } from '@ping/core/primitives/Dialog';
import { TextArea } from '@ping/core/primitives/TextArea';
import { type FormEvent, useEffect, useId, useRef } from 'react';
import type { DecisionFormDialogProps } from './DecisionFormDialog.types';
import styles from './DecisionFormDialog.module.css';

/**
 * The decision dialog's UI, shared by single and bulk decisions: title,
 * justification field, alerts, and Cancel / submit. Each flow keeps its own
 * rules and server calls and renders this.
 */
export function DecisionFormDialog(props: DecisionFormDialogProps) {
  const { title, description, children, submitting, closeOnly, failure, onClose } = props;
  const formId = useId();
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  // A new validation error (inline or a 422) sends the reviewer to the field.
  useEffect(() => {
    if (props.fieldError) fieldRef.current?.focus();
  }, [props.fieldError]);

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
              {failure ? 'Try again' : props.submitLabel}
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
          readOnly={closeOnly || submitting}
          aria-required={props.required}
          rows={4}
        />
      </form>
    </Dialog>
  );
}
