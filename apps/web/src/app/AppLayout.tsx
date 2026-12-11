import { Avatar } from '@ara/core/Avatar';
import { Menu } from '@ara/core/Menu';
import { SideNav } from '@ara/core/SideNav';
import { Button } from '@ara/core/Button';
import { PageLayout } from '@ara/core/composite/PageLayout';
import { Spinner } from '@ara/core/Spinner';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigate, useNavigation, useRouteError } from 'react-router';
import styles from './AppLayout.module.css';
import { BrandMark, RequestsIcon } from './icons';
import { useServices } from './services';

const APP_NAME = 'Ping Governance';

const routerLink = ({ href, children, ...rest }: { href: string; children: ReactNode; className?: string }) => (
  <Link to={href} {...rest}>
    {children}
  </Link>
);

/**
 * The rail is the only chrome: product mark on top, navigation in the
 * middle, the account menu at the foot. No header bar, so the queue gets
 * the full height.
 */
function AppSideNav() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { currentUser } = useServices();
  return (
    <SideNav
      label="Main"
      variant="rail"
      header={
        <Link to="/requests" className={styles.brand}>
          <BrandMark />
          <span className={styles.srOnly}>{APP_NAME}</span>
        </Link>
      }
      items={[{ label: 'Requests', href: '/requests', icon: <RequestsIcon />, current: pathname.startsWith('/requests') }]}
      footer={
        <Menu
          placement="right-end"
          showIndicator={false}
          trigger={
            <>
              <Avatar name={currentUser.name} />
              <span className={styles.srOnly}>{currentUser.name}</span>
            </>
          }
          items={[
            { id: 'profile', label: 'Profile', onSelect: () => navigate('/profile') },
            { id: 'logout', label: 'Log out', onSelect: () => navigate('/signed-out') },
          ]}
        />
      }
      renderLink={routerLink}
    />
  );
}

/** Shell for every route: skip link, header, main. Route chunks load into the Outlet. */
export function AppLayout() {
  const navigation = useNavigation();
  const { pathname } = useLocation();
  // Moving to another page whose chunk is still downloading. Query-string
  // changes on the same page (filters, paging) never show this.
  const loadingPage = navigation.state === 'loading' && navigation.location?.pathname !== pathname;
  return (
    <PageLayout skipLinkLabel="Skip to main content" sidebar={<AppSideNav />}>
      {loadingPage ? (
        <div className={styles.routeLoading}>
          <Spinner label="Loading page" showLabel />
        </div>
      ) : (
        <Outlet />
      )}
    </PageLayout>
  );
}

/** First paint while the initial route chunk loads. */
export function RouteFallback() {
  return (
    <div className={styles.routeLoading}>
      <Spinner label="Loading page" showLabel />
    </div>
  );
}

/** A route failed to render or its chunk failed to download (e.g. after a deploy). */
export function RouteError() {
  const error = useRouteError();
  console.error(error);
  return (
    <PageLayout skipLinkLabel="Skip to main content" sidebar={<AppSideNav />}>
      <div className={styles.message} role="alert">
        <h1>This page could not be loaded</h1>
        <p>Reloading usually fixes it.</p>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    </PageLayout>
  );
}

export function NotFound() {
  return (
    <div className={styles.message}>
      <h1>Page not found</h1>
      <Link to="/requests">Go to access requests</Link>
    </div>
  );
}

/**
 * Shown after Log out. With a real identity provider, Log out would end the
 * session there first (OIDC end-session) and redirect here.
 */
export function SignedOut() {
  return (
    <main className={styles.signedOut}>
      <div className={styles.signedOutCard}>
        <span className={styles.brand} aria-hidden="true">
          <BrandMark />
        </span>
        <h1>You have logged out</h1>
        <p>Your session has ended.</p>
        <Link to="/requests" className={styles.signInLink}>
          Log in again
        </Link>
      </div>
    </main>
  );
}
