import { Button } from '@ping/core/primitives/Button';
import { PageLayout } from '@ping/core/primitives/PageLayout';
import { Spinner } from '@ping/core/primitives/Spinner';
import type { ReactNode } from 'react';
import { Link, Outlet, useLocation, useNavigation, useRouteError } from 'react-router';
import { AppSideNav } from './AppSideNav';
import styles from './AppLayout.module.css';

/** The page frame: skip link, the rail, and the page content. */
function Shell({ children }: { children: ReactNode }) {
  return (
    <PageLayout skipLinkLabel="Skip to main content" sidebar={<AppSideNav />}>
      {children}
    </PageLayout>
  );
}

/** While a page's code is downloading: on first paint, and when moving to another page. */
export function PageLoading() {
  return (
    <div className={styles.routeLoading}>
      <Spinner label="Loading page" showLabel />
    </div>
  );
}

/** Shell for every route. Route chunks load into the Outlet. */
export function AppLayout() {
  const navigation = useNavigation();
  const { pathname } = useLocation();
  // Moving to another page whose chunk is still downloading. Query-string
  // changes on the same page (filters, paging) never show this.
  const loadingPage = navigation.state === 'loading' && navigation.location?.pathname !== pathname;
  return <Shell>{loadingPage ? <PageLoading /> : <Outlet />}</Shell>;
}

/** A route failed to render or its chunk failed to download (e.g. after a deploy). */
export function RouteError() {
  console.error(useRouteError());
  return (
    <Shell>
      <div className={styles.message} role="alert">
        <h1>This page could not be loaded</h1>
        <p>Reloading usually fixes it.</p>
        <Button variant="primary" onClick={() => window.location.reload()}>
          Reload
        </Button>
      </div>
    </Shell>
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
