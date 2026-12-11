import { defineConfig } from 'vitest/config';

// `npm test` at the root runs every workspace's suite; each workspace
// declares its own environment (node or jsdom) in its vitest.config.ts.
export default defineConfig({
  test: {
    projects: ['apps/*', 'packages/*'],
    passWithNoTests: true,
  },
});
