import type { ReactNode } from 'react';

export interface DrawerProps {
  open: boolean;
  /** Called on Esc, backdrop click or the close button (when dismissible). */
  onClose: () => void;
  /** Heading of the drawer; also its accessible name. */
  title: ReactNode;
  children?: ReactNode;
  /** Extra controls in the header, before the close button (e.g. "Open full page"). */
  headerActions?: ReactNode;
  /** Pinned below the scrolling body, e.g. primary actions. */
  footer?: ReactNode;
  /** Accessible name of the × button. */
  closeLabel: string;
  /** false while something must not be interrupted. Default true. */
  dismissible?: boolean;
  /**
   * Where focus goes when the drawer closes. Default: the element focused
   * before it opened. Needed when it opened without one (e.g. from a link
   * or the URL), so keyboard users land back where they belong.
   */
  finalFocus?: () => HTMLElement | null;
}
