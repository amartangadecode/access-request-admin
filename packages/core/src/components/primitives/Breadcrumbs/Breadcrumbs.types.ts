import type { ReactNode } from 'react';

export interface BreadcrumbItem {
  label: ReactNode;
  /** Omit for the current page (rendered as text with aria-current="page"). */
  href?: string;
}

export interface BreadcrumbLinkProps {
  href: string;
  className?: string;
  children: ReactNode;
}

export interface BreadcrumbsProps {
  /** Accessible name of the nav landmark, e.g. "Breadcrumb". */
  label: string;
  /** From the top level down to the current page (last). */
  items: BreadcrumbItem[];
  /** Renders links. Default: a plain <a>; pass your router's link for client-side navigation. */
  renderLink?: (props: BreadcrumbLinkProps) => ReactNode;
}
