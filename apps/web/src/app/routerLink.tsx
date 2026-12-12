import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Adapter so core components (Header, SideNav, Breadcrumbs) navigate through the router. */
export const routerLink = ({ href, children, ...rest }: { href: string; children: ReactNode; className?: string }) => (
  <Link to={href} {...rest}>
    {children}
  </Link>
);
