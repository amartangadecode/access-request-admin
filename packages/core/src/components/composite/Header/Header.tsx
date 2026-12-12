import type { ReactNode } from 'react';
import { cx } from '../../../utils/cx';
import { Menu } from '../../primitives/Menu/Menu';
import styles from './Header.module.css';
import type { HeaderLinkProps, HeaderProps } from './Header.types';
import { Avatar } from '../../primitives/Avatar/Avatar';

const plainLink = (props: HeaderLinkProps) => <a {...props} />;

export function Header({
  appName,
  homeHref,
  navItems = [],
  navLabel,
  user,
  userMenuItems = [],
  renderLink = plainLink,
  className,
  ...rest
}: HeaderProps): ReactNode {
  const profile = user && (
    <span className={styles.profile}>
      <Avatar name={user.name} />
      <span className={styles.userName}>{user.name}</span>
    </span>
  );

  return (
    <header {...rest} className={cx(styles.root, className)}>
      <div className={styles.start}>
        {renderLink({ href: homeHref, className: styles.brand, children: appName })}
        {navItems.length > 0 && (
          <nav aria-label={navLabel}>
            <ul className={styles.navList}>
              {navItems.map((item) => (
                <li key={item.href}>
                  {renderLink({
                    href: item.href,
                    className: styles.navLink,
                    'aria-current': item.current ? 'page' : undefined,
                    children: item.label,
                  })}
                </li>
              ))}
            </ul>
          </nav>
        )}
      </div>
      {profile &&
        (userMenuItems.length > 0 ? <Menu trigger={profile} items={userMenuItems} align="end" /> : profile)}
    </header>
  );
}
