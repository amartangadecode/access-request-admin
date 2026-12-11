import { readFileSync } from 'node:fs';
import type { AccessRequest } from '@ara/contracts/access-requests';

/** In-memory records, in dataset order. Restarting the process resets them. */
export interface Store {
  all: () => readonly AccessRequest[];
  get: (requestId: string) => AccessRequest | undefined;
  replace: (record: AccessRequest) => void;
}

export function createStore(records: readonly AccessRequest[]): Store {
  // Own copy: callers (and tests) can't mutate our state through their references.
  const byId = new Map(structuredClone(records).map((r) => [r.requestId, r]));
  return {
    all: () => [...byId.values()],
    get: (id) => byId.get(id),
    replace: (record) => {
      byId.set(record.requestId, record);
    },
  };
}

/**
 * Reads the dataset. Only the shape needed to serve it is checked (an array
 * of objects with a string requestId); everything else is trusted to match
 * the documented shape, with optional fields allowed to be absent.
 */
export function loadDataset(path: string): AccessRequest[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`Could not read dataset at ${path}: ${(error as Error).message}`);
  }
  if (!Array.isArray(parsed)) throw new Error(`Dataset at ${path} must be a JSON array.`);
  parsed.forEach((record, index) => {
    if (typeof record !== 'object' || record === null || typeof (record as { requestId?: unknown }).requestId !== 'string') {
      throw new Error(`Dataset record ${index} has no string requestId.`);
    }
  });
  const ids = new Set(parsed.map((r: AccessRequest) => r.requestId));
  if (ids.size !== parsed.length) throw new Error('Dataset contains duplicate requestIds.');
  return parsed as AccessRequest[];
}
