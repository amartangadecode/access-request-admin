import { useCallback, useEffect, useId, useRef, type MouseEvent, type ReactNode, type SyntheticEvent } from 'react';
import styles from './Drawer.module.css';
import type { DrawerProps } from './Drawer.types';

/**
 * Modal side sheet on the native <dialog>: full height on the right, with a
 * focus trap, inert background and Esc handling from the platform. Focus
 * goes to the title on open and, on close, to `finalFocus` or back to the opener.
 */
export function Drawer({
  open,
  onClose,
  title,
  children,
  headerActions,
  footer,
  closeLabel,
  dismissible = true,
  finalFocus,
}: DrawerProps): ReactNode {
  const ref = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const returnFocusTo = useRef<HTMLElement | null>(null);
  // The latest finalFocus, readable from the unmount cleanup.
  const finalFocusRef = useRef(finalFocus);
  finalFocusRef.current = finalFocus;
  // Reads refs only, so one stable function for the whole lifetime.
  const restoreFocus = useCallback(() => (finalFocusRef.current?.() ?? returnFocusTo.current)?.focus(), []);
  const titleId = useId();

  useEffect(() => {
    const drawer = ref.current;
    if (!drawer) return;
    if (open && !drawer.open) {
      returnFocusTo.current = document.activeElement as HTMLElement | null;
      drawer.showModal();
      // Start at the heading so screen readers announce what opened.
      titleRef.current?.focus();
    } else if (!open && drawer.open) {
      drawer.close();
      restoreFocus();
    }
  }, [open, restoreFocus]);

  useEffect(() => () => restoreFocus(), [restoreFocus]);

  const requestClose = () => {
    if (dismissible) onClose();
  };

  // React propagates `cancel` through the component tree, so Esc in a dialog
  // nested inside (e.g. a confirmation) would arrive here too. Only our own counts.
  const onCancel = (event: SyntheticEvent<HTMLDialogElement>) => {
    event.preventDefault();
    if (event.target === event.currentTarget) requestClose();
  };

  // A click whose target is the <dialog> itself landed on the backdrop.
  const onClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) requestClose();
  };

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: the backdrop click is a mouse shortcut; Esc is the keyboard equivalent (onCancel).
    <dialog ref={ref} className={styles.drawer} aria-labelledby={titleId} onCancel={onCancel} onClick={onClick}>
      {open && (
        <>
          <div className={styles.header}>
            <h2 id={titleId} ref={titleRef} tabIndex={-1} className={styles.title}>
              {title}
            </h2>
            <div className={styles.headerActions}>
              {headerActions}
              <button type="button" className={styles.close} aria-label={closeLabel} onClick={requestClose} disabled={!dismissible}>
                <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
                  <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>
          <div className={styles.body}>{children}</div>
          {footer && <div className={styles.footer}>{footer}</div>}
        </>
      )}
    </dialog>
  );
}
