import { Navigate, type RouteObject } from 'react-router';
import { AppLayout, NotFound, PageLoading, RouteError } from './layout/AppLayout';
import { SignedOut } from './layout/SignedOut';

/**
 * Every route of the app. Pages are lazy: each dynamic import is a separate
 * chunk (JS and CSS) fetched the first time its route is visited.
 */
export const routes: RouteObject[] = [
  // Outside the shell: nothing to navigate to once logged out.
  { path: '/signed-out', Component: SignedOut },
  {
    path: '/',
    Component: AppLayout,
    ErrorBoundary: RouteError,
    HydrateFallback: PageLoading,
    children: [
      { index: true, element: <Navigate to="/requests" replace /> },
      {
        path: 'requests',
        lazy: async () => ({ Component: (await import('../features/requests/queue/QueuePage')).QueuePage }),
      },
      {
        path: 'requests/:requestId',
        lazy: async () => ({ Component: (await import('../features/requests/detail/RequestDetailPage')).RequestDetailPage }),
      },
      {
        path: 'profile',
        lazy: async () => ({ Component: (await import('../features/profile/ProfilePage')).ProfilePage }),
      },
      { path: '*', Component: NotFound },
    ],
  },
];
