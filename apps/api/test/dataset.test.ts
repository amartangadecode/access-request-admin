import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { createStore, loadDataset } from '../src/store';

const DATASET = fileURLToPath(new URL('../../../data/requests.json', import.meta.url));

describe('the provided dataset', () => {
  // Robustness only: no counts or names from the dataset are asserted.
  it('loads, and every record is reachable by paging through the API and by id', async () => {
    const records = loadDataset(DATASET);
    const api = request(createApp({ store: createStore(records), defaultActor: 'x' }));
    const seen: string[] = [];
    for (let page = 1; ; page++) {
      const { body } = await api.get(`/requests?pageSize=10&page=${page}`);
      if (body.items.length === 0) break;
      seen.push(...body.items.map((i: { requestId: string }) => i.requestId));
    }
    expect(seen.sort()).toEqual(records.map((r) => r.requestId).sort());
    for (const r of records) expect((await api.get(`/requests/${encodeURIComponent(r.requestId)}`)).status).toBe(200);
  });

  it('every sort key works on the real data, including records with missing optional fields', async () => {
    const api = request(createApp({ store: createStore(loadDataset(DATASET)), defaultActor: 'x' }));
    for (const sortBy of ['requestedAt', 'dueDate', 'requester', 'resource', 'priority']) {
      for (const sortDir of ['asc', 'desc']) {
        expect((await api.get('/requests').query({ sortBy, sortDir, pageSize: 100 })).status).toBe(200);
      }
    }
  });
});

describe('loadDataset', () => {
  const write = (content: string) => {
    const file = join(mkdtempSync(join(tmpdir(), 'ds-')), 'data.json');
    writeFileSync(file, content);
    return file;
  };

  it.each([
    ['not JSON', '{oops', /Could not read/],
    ['not an array', '{"a":1}', /JSON array/],
    ['record without requestId', '[{"status":"PENDING"}]', /requestId/],
    ['duplicate ids', '[{"requestId":"a"},{"requestId":"a"}]', /duplicate/],
  ])('rejects %s with a clear message', (_name, content, message) => {
    expect(() => loadDataset(write(content))).toThrow(message);
  });

  it('reports a missing file with its path', () => {
    expect(() => loadDataset('/no/such/file.json')).toThrow('/no/such/file.json');
  });
});
