import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'web', environment: 'jsdom', setupFiles: ['./test/setup.ts'], env: { VITE_USER_NAME: 'Test Reviewer' } },
});
