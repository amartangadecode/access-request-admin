import { headersMiddleware, type Middleware, unauthorizedMiddleware } from '@ping/api-client';
import { type AccessRequestsClient, createAccessRequestsClient } from '@ping/api-client/access-requests';
import { createContext, type ReactNode, useContext } from 'react';
import { currentUser } from './currentUser';

/**
 * The API clients, created once at the root and injected, so tests can pass
 * typed fakes instead of mocking modules.
 */
export interface Services {
  accessRequests: AccessRequestsClient;
}

/** Same origin: the dev/preview server forwards /api to the services. */
const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';

/**
 * Applied to every call of every service:
 * - who is acting (the API records it as decidedBy); with real auth, an Authorization header
 * - a 401 means the session is gone (the mock API has no auth, so not today)
 */
function apiMiddleware(onUnauthorized: () => void): Middleware[] {
  return [headersMiddleware(() => ({ 'X-Actor': currentUser.name })), unauthorizedMiddleware(onUnauthorized)];
}

export function createServices({ onUnauthorized }: { onUnauthorized: () => void }): Services {
  const middleware = apiMiddleware(onUnauthorized);
  return {
    accessRequests: createAccessRequestsClient({ baseUrl: API_BASE_URL, middleware }),
  };
}

const ServicesContext = createContext<Services | null>(null);

export function ServicesProvider({ services, children }: { services: Services; children: ReactNode }) {
  return <ServicesContext.Provider value={services}>{children}</ServicesContext.Provider>;
}

export function useServices(): Services {
  const services = useContext(ServicesContext);
  if (!services) throw new Error('useServices must be used inside <ServicesProvider>.');
  return services;
}
