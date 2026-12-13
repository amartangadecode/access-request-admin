import { useEffect, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import styles from './Dialog.module.css';
import type { DialogProps } from './Dialog.types';

/**
 * Modal dialog on the native <dialog> element: showModal() gives the focus
 * trap, Esc handling and an inert background for free. Focus returns to the
 * element that had it before opening; `initialFocus` picks where it starts.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  closeLabel,
  dismissible: dismissibleProp = true,
  busy = false,
  initialFocus,
}: DialogProps): ReactNode {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      returnFocusTo.current = document.activeElement as HTMLElement | null;
      dialog.showModal();
      // After showModal(): its own focusing steps would override an earlier focus.
      initialFocus?.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
      returnFocusTo.current?.focus();
    }
  }, [open, initialFocus]);

  // Unmounting while open must also hand focus back.
  useEffect(() => () => returnFocusTo.current?.focus(), []);

  // Busy means nothing can be done, closing included.
  const dismissible = dismissibleProp && !busy;

  const requestClose = () => {
    if (dismissible) onClose();
  };

  // A click whose target is the <dialog> itself landed on the backdrop.
  const onBackdropClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) requestClose();
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the backdrop click is a mouse shortcut; Esc is the keyboard equivalent (onCancel).
    <dialog
      ref={ref}
      className={styles.dialog}
      data-busy={busy || undefined}
      aria-busy={busy || undefined}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        // Keep React in charge of open/closed; Esc only asks to close. React
        // propagates `cancel` through the tree, so ignore a nested dialog's.
        event.preventDefault();
        if (event.target === event.currentTarget) requestClose();
      }}
      onClick={onBackdropClick}
    >
      {open && (
        <div className={styles.inner}>
          <div className={styles.header}>
            <div>
              <h2 id={titleId} className={styles.title}>
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className={styles.description}>
                  {description}
                </p>
              )}
            </div>
            <button type="button" className={styles.close} aria-label={closeLabel} onClick={requestClose} disabled={!dismissible}>
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
          {children}
          {footer && <div className={styles.footer}>{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
