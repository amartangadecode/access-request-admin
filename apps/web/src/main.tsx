import '@ara/core/styles.css';
import { createAccessRequestsClient } from '@ara/api-client/access-requests';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createClock } from './app/clock';
import { routerStorage } from './app/routerStorage';
import { routes } from './app/routes';
import { ServicesProvider, type Services } from './app/services';

const router = createBrowserRouter(routes);

const services: Services = {
  accessRequests: createAccessRequestsClient({ baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:4000' }),
  queryStorage: routerStorage(router),
  now: createClock(window.location.search),
  // No login yet: the user comes from config and is sent as X-Actor with decisions.
  currentUser: { name: import.meta.env.VITE_USER_NAME || 'Jordan Lee', role: 'Access request administrator' },
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ServicesProvider services={services}>
      <RouterProvider router={router} />
    </ServicesProvider>
  </StrictMode>,
);
