import type { ReactNode } from 'react';

export interface SideNavItem {
  label: string;
  href: string;
  /** Decorative; the label remains the accessible name, also in the rail. */
  icon?: ReactNode;
  /** Marks the item as the current page (aria-current="page"). */
  current?: boolean;
  /** 'end' pins the item to the bottom of the nav (e.g. profile, settings). Default 'start'. */
  placement?: 'start' | 'end';
}

/** Props for each link; spread them onto your router's link. */
export interface SideNavLinkProps {
  href: string;
  className?: string;
  'aria-current'?: 'page';
  children: ReactNode;
}

export interface SideNavProps {
  /** Accessible name of the nav landmark, e.g. "Main". */
  label: string;
  items: SideNavItem[];
  /**
   * full: icon + label (default). rail: icons only, with the label shown as a
   * tooltip on hover and keyboard focus; items should have icons.
   */
  variant?: 'full' | 'rail';
  /** Above the items, e.g. a product mark. */
  header?: ReactNode;
  /** Below everything, at the bottom, e.g. an account menu. */
  footer?: ReactNode;
  /** Renders links. Default: a plain <a>; pass your router's link for client-side navigation. */
  renderLink?: (props: SideNavLinkProps) => ReactNode;
}
