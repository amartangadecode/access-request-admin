import axe from 'axe-core';
import { expect } from 'vitest';

/**
 * Runs axe on a rendered component. Two rules are off because jsdom cannot
 * judge them: color-contrast (no layout/paint; covered by the token contrast
 * check) and region (components are tested outside a full page of landmarks).
 */
export async function expectNoA11yViolations(container: Element): Promise<void> {
  const results = await axe.run(container, {
    rules: { 'color-contrast': { enabled: false }, region: { enabled: false } },
  });
  expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
}
