import type { MouseEvent, ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './PageLayout.module.css';
import type { PageLayoutProps } from './PageLayout.types';

export function PageLayout({
  header,
  sidebar,
  children,
  skipLinkLabel,
  mainId = 'main-content',
  className,
  ...rest
}: PageLayoutProps): ReactNode {
  // Move focus explicitly: following the #hash alone scrolls but does not
  // reliably focus, and would clash with client-side routing.
  const skipToMain = (event: MouseEvent<HTMLAnchorElement>) => {
    const main = document.getElementById(mainId);
    if (!main) return;
    event.preventDefault();
    main.focus();
  };

  return (
    <div {...rest} className={cx(styles.root, className)} data-has-header={header ? '' : undefined}>
      <a href={`#${mainId}`} className={styles.skipLink} onClick={skipToMain}>
        {skipLinkLabel}
      </a>
      {header}
      <div className={styles.body}>
        {sidebar && <div className={styles.sidebar}>{sidebar}</div>}
        <main id={mainId} tabIndex={-1} className={styles.main}>
          {children}
        </main>
      </div>
    </div>
  );
}
