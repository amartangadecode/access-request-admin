import { afterEach, describe, expect, it } from 'vitest';
import { noModalOpen } from './queryClient';

describe('noModalOpen (refetch on window focus)', () => {
  afterEach(() => document.body.replaceChildren());

  it('allows a refresh when no dialog or drawer is open', () => {
    document.body.innerHTML = '<dialog></dialog>';
    expect(noModalOpen()).toBe(true);
  });

  it('holds the refresh while one is open', () => {
    document.body.innerHTML = '<dialog open></dialog>';
    expect(noModalOpen()).toBe(false);
  });
});
