import { Navigate, type RouteObject } from 'react-router';
import { AppLayout, NotFound, RouteError, RouteFallback, SignedOut } from './AppLayout';

/**
 * Each feature is a lazy route: its JS and CSS are separate chunks fetched
 * the first time the route is visited.
 */
export const routes: RouteObject[] = [
  // Outside the shell: nothing to navigate to once logged out.
  { path: '/signed-out', Component: SignedOut },
  {
    path: '/',
    Component: AppLayout,
    ErrorBoundary: RouteError,
    HydrateFallback: RouteFallback,
    children: [
      { index: true, element: <Navigate to="/requests" replace /> },
      { path: 'requests', lazy: () => import('../features/requests/route') },
      { path: 'profile', lazy: () => import('../features/profile/route') },
      { path: '*', Component: NotFound },
    ],
  },
];
