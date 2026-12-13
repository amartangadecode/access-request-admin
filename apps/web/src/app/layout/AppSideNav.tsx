import { Avatar } from '@ping/core/primitives/Avatar';
import { Menu } from '@ping/core/primitives/Menu';
import { SideNav } from '@ping/core/primitives/SideNav';
import { VisuallyHidden } from '@ping/core/primitives/VisuallyHidden';
import { Link, useLocation, useNavigate } from 'react-router';
import { currentUser } from '../currentUser';
import { BrandMark, RequestsIcon } from '../icons';
import { routerLink } from '../routerLink';
import styles from './AppSideNav.module.css';

const APP_NAME = 'Ping Governance';

/** The product mark in its accent tile. Decorative unless given a link around it. */
export function Brand() {
  return (
    <span className={styles.brand} aria-hidden="true">
      <BrandMark />
    </span>
  );
}

/** The signed-in user's avatar, opening Profile and Log out. */
function AccountMenu() {
  const navigate = useNavigate();
  return (
    <Menu
      placement="right-end"
      showIndicator={false}
      trigger={
        <>
          <Avatar name={currentUser.name} />
          <VisuallyHidden>{currentUser.name}</VisuallyHidden>
        </>
      }
      items={[
        { id: 'profile', label: 'Profile', onSelect: () => navigate('/profile') },
        { id: 'logout', label: 'Log out', onSelect: () => navigate('/signed-out') },
      ]}
    />
  );
}

/**
 * The rail is the only chrome: product mark on top, navigation in the middle,
 * the account menu at the foot. No header bar, so the queue gets the full height.
 */
export function AppSideNav() {
  const { pathname } = useLocation();
  return (
    <SideNav
      label="Main"
      variant="rail"
      header={
        <Link to="/requests" className={styles.brandLink}>
          <Brand />
          <VisuallyHidden>{APP_NAME}</VisuallyHidden>
        </Link>
      }
      items={[{ label: 'Requests', href: '/requests', icon: <RequestsIcon />, current: pathname.startsWith('/requests') }]}
      footer={<AccountMenu />}
      renderLink={routerLink}
    />
  );
}
