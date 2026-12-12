import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(cleanup);

// A fixed "now" (20 Sep 2026, midday) so due-date urgency is deterministic against the fixtures.
vi.setSystemTime(new Date(2026, 8, 20, 12));

// jsdom has no <dialog> modal API; mimic the attribute behavior browsers have.
if (typeof HTMLDialogElement !== 'undefined' && !HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
}
