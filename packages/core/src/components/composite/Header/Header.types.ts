import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { MenuItem } from '../../primitives/Menu/Menu.types';

export interface HeaderNavItem {
  label: string;
  href: string;
  /** Marks the item as the current page (aria-current="page"). */
  current?: boolean;
}

export interface HeaderUser {
  name: string;
}

/** Props for every link the header renders; spread them onto your router's link. */
export interface HeaderLinkProps {
  href: string;
  className?: string;
  'aria-current'?: 'page';
  children: ReactNode;
}

export interface HeaderProps extends Omit<ComponentPropsWithoutRef<'header'>, 'children'> {
  appName: string;
  /** Where the app name links to. */
  homeHref: string;
  navItems?: HeaderNavItem[];
  /** Accessible name of the nav landmark; required when navItems are given. */
  navLabel?: string;
  user?: HeaderUser;
  /** Account menu actions. Without them the user is shown but not interactive. */
  userMenuItems?: MenuItem[];
  /** Renders links (app name, nav). Default: a plain <a>; pass your router's link for client-side navigation. */
  renderLink?: (props: HeaderLinkProps) => ReactNode;
}
