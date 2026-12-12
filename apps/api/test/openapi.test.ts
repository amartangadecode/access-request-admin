import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { DEFAULT_PAGE_SIZE, MAX_BULK_ITEMS } from '../src/constants';

// Hand-written constants must agree with what the spec documents.
const spec = readFileSync(createRequire(import.meta.url).resolve('@ping/access-requests-openapi/openapi.yaml'), 'utf8');

describe('server constants agree with the OpenAPI contract', () => {
  it('default page size', () => {
    expect(spec).toMatch(new RegExp(`name: pageSize[\\s\\S]*?default: ${DEFAULT_PAGE_SIZE}\\b`));
  });

  it('bulk batch limit', () => {
    expect(spec).toMatch(new RegExp(`maxItems: ${MAX_BULK_ITEMS}\\b`));
  });
});
