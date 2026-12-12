import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/*
 * The dashboard calls its own origin (/api); this forwards those calls to the
 * Access Requests service, the way a reverse proxy or BFF would in production.
 * No CORS involved, and the service's address stays out of the browser.
 */
const proxy = {
  '/api': {
    target: process.env.API_PROXY_TARGET ?? 'http://localhost:4000',
    rewrite: (path: string) => path.replace(/^\/api/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { port: Number(process.env.WEB_PORT ?? 5173), strictPort: true, proxy },
  preview: { proxy },
});
