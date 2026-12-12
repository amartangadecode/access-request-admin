import type { ReactNode } from 'react';
import styles from './Breadcrumbs.module.css';
import type { BreadcrumbLinkProps, BreadcrumbsProps } from './Breadcrumbs.types';

const plainLink = (props: BreadcrumbLinkProps) => <a {...props} />;

/** Where the page sits in the app, with links back up (WAI-ARIA breadcrumb pattern). */
export function Breadcrumbs({ label, items, renderLink = plainLink }: BreadcrumbsProps): ReactNode {
  return (
    <nav aria-label={label}>
      <ol className={styles.list}>
        {items.map((item, index) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a trail is a fixed, ordered path; position is its identity.
          <li key={index} className={styles.item}>
            {item.href ? (
              renderLink({ href: item.href, className: styles.link, children: item.label })
            ) : (
              <span className={styles.current} aria-current="page">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
