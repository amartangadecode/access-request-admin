import type { ReactNode, RefObject } from 'react';

export interface DialogProps {
  open: boolean;
  /** Called on Esc, backdrop click or the close button (when dismissible). */
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Actions row, e.g. Cancel / Submit. */
  footer?: ReactNode;
  /** Accessible name of the × button. */
  closeLabel: string;
  /** false while something must not be interrupted (e.g. a submit in flight). Default true. */
  dismissible?: boolean;
  /**
   * Work in progress (e.g. a submit in flight): the whole dialog is covered by
   * a spinner and can't be used or dismissed; aria-busy for screen readers.
   */
  busy?: boolean;
  /**
   * Element to focus once the dialog has opened (e.g. the main field).
   * Default: the browser's choice, the first focusable element.
   */
  initialFocus?: RefObject<HTMLElement | null>;
}
