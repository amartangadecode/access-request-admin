import type { AccessRequestsClient } from '@ara/api-client/access-requests';
import type { QueryStorage } from '@ara/core/hooks';
import { createContext, useContext, type ReactNode } from 'react';

export interface CurrentUser {
  name: string;
  role: string;
}

/**
 * Everything features need from the outside world, injected once at the root.
 * Tests pass fakes here instead of mocking modules.
 */
export interface Services {
  accessRequests: AccessRequestsClient;
  /** Where list state lives: the router's URL in the app, memory in tests. */
  queryStorage: QueryStorage;
  /** "Now", for due-date urgency. */
  now: () => Date;
  currentUser: CurrentUser;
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
