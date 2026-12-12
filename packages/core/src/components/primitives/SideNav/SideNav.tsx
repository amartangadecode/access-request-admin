import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import styles from './SideNav.module.css';
import type { SideNavItem, SideNavLinkProps, SideNavProps } from './SideNav.types';

const plainLink = (props: SideNavLinkProps) => <a {...props} />;

/** Primary navigation as a vertical list: full (icon + label) or a compact icon rail. */
export function SideNav({
  label,
  items,
  variant = 'full',
  header,
  footer,
  renderLink = plainLink,
}: SideNavProps): ReactNode {
  const start = items.filter((item) => item.placement !== 'end');
  const end = items.filter((item) => item.placement === 'end');

  const list = (group: SideNavItem[], className: string | undefined) => (
    <ul className={className}>
      {group.map((item) => (
          <li key={item.href}>
            {renderLink({
              href: item.href,
              className: styles.link,
              'aria-current': item.current ? 'page' : undefined,
              children: (
                <>
                  {item.icon && (
                    <span className={styles.icon} aria-hidden="true">
                      {item.icon}
                    </span>
                  )}
                  <span className={styles.label}>{item.label}</span>
                </>
              ),
            })}
          </li>
      ))}
    </ul>
  );

  return (
    <div className={styles.root} data-variant={variant}>
      {header && <div className={styles.header}>{header}</div>}
      <nav aria-label={label} className={styles.nav}>
        {list(start, styles.list)}
        {end.length > 0 && list(end, cx(styles.list, styles.end))}
      </nav>
      {footer && <div className={styles.footer}>{footer}</div>}
    </div>
  );
}
