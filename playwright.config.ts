import { defineConfig } from '@playwright/test';

/*
 * End-to-end tests: a real browser against the real API and dashboard, on
 * their own ports so they never touch a running dev setup. The API starts
 * fresh for every run (in-memory data), and tests run one at a time because
 * decisions change shared data.
 */
const API_PORT = 4100;
const WEB_PORT = 5174;

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      command: 'npm run start -w @ping/api',
      env: { API_PORT: String(API_PORT), API_LATENCY_MS: '0' },
      url: `http://localhost:${API_PORT}/requests?pageSize=1`,
      reuseExistingServer: false,
    },
    {
      // The production build, served by vite preview: tests what ships, and never clashes with a dev server.
      command: `npm run build -w @ping/web && npm run preview -w @ping/web -- --port ${WEB_PORT} --strictPort`,
      env: { WEB_PORT: String(WEB_PORT), API_PROXY_TARGET: `http://localhost:${API_PORT}`, VITE_USER_NAME: 'E2E Reviewer' },
      url: `http://localhost:${WEB_PORT}/`,
      reuseExistingServer: false,
    },
  ],
});
