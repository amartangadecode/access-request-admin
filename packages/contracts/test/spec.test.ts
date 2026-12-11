import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PAGE_SIZE, MAX_BULK_ITEMS } from '../src/access-requests';

// Hand-written constants must agree with what the spec documents.
const spec = readFileSync(new URL('../openapi/access-requests.yaml', import.meta.url), 'utf8');

describe('constants agree with the OpenAPI spec', () => {
  it('default page size', () => {
    expect(spec).toMatch(new RegExp(`name: pageSize[\\s\\S]*?default: ${DEFAULT_PAGE_SIZE}\\b`));
  });

  it('bulk batch limit', () => {
    expect(spec).toMatch(new RegExp(`maxItems: ${MAX_BULK_ITEMS}\\b`));
  });
});
