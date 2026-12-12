import type { ComponentPropsWithoutRef, ReactNode } from 'react';

export interface PageLayoutProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Usually a <Header />. Rendered between the skip link and main. */
  header?: ReactNode;
  /** Usually a <SideNav />. Rendered beside main, below the header. */
  sidebar?: ReactNode;
  children: ReactNode;
  /** Text of the skip link (the first tab stop on the page). */
  skipLinkLabel: string;
  /** id of the <main> element the skip link targets. */
  mainId?: string;
}
