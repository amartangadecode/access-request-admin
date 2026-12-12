import '@ping/core/styles.css';
import { createAccessRequestsClient } from '@ping/api-client/access-requests';
import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { createQueryClient } from './app/queryClient';
import { routes } from './app/routes';
import { ServicesProvider, type Services } from './app/services';

const router = createBrowserRouter(routes);
const queryClient = createQueryClient();

const services: Services = {
  accessRequests: createAccessRequestsClient({ baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:4000' }),
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ServicesProvider services={services}>
        <RouterProvider router={router} />
      </ServicesProvider>
    </QueryClientProvider>
  </StrictMode>,
);
