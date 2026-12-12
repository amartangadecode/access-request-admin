import '@ping/core/styles.css';
import { headersMiddleware, unauthorizedMiddleware } from '@ping/api-client';
import { createAccessRequestsClient } from '@ping/api-client/access-requests';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { currentUser } from './app/currentUser';
import { createQueryClient } from './app/queryClient';
import { routes } from './app/routes';
import { ServicesProvider, type Services } from './app/services';

const router = createBrowserRouter(routes);
const queryClient = createQueryClient();

const services: Services = {
  accessRequests: createAccessRequestsClient({
    // Same origin: the dev/preview server proxies /api to the service, as a reverse proxy or BFF would.
    baseUrl: import.meta.env.VITE_API_URL || '/api',
    middleware: [
      // Who is acting; the API records it as decidedBy. With real auth: an Authorization header from the session.
      headersMiddleware(() => ({ 'X-Actor': currentUser.name })),
      // The mock API has no auth, so this never fires today; with sessions, an expired one ends here.
      unauthorizedMiddleware(() => void router.navigate('/signed-out')),
    ],
  }),
};

const root = document.getElementById('root');
if (!root) throw new Error('index.html has no #root element.');

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ServicesProvider services={services}>
        <RouterProvider router={router} />
      </ServicesProvider>
    </QueryClientProvider>
  </StrictMode>,
);
