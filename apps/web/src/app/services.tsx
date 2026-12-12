import type { AccessRequestsClient } from '@ping/api-client/access-requests';
import { createContext, useContext, type ReactNode } from 'react';

/**
 * The API clients, created once at the root and injected, so tests can pass
 * typed fakes instead of mocking modules. (The current user is a plain
 * config module: app/currentUser.ts.)
 */
export interface Services {
  accessRequests: AccessRequestsClient;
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
