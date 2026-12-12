import { defineProject } from 'vitest/config';

export default defineProject({
  test: { name: 'access-requests-policy', environment: 'node' },
});
