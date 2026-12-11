import { describe, expect, it } from 'vitest';
import { toListQuery } from './fetchRequests';

describe('toListQuery', () => {
  it('maps filters, sort and paging to API params, leaving unset filters out', () => {
    expect(
      toListQuery({
        filters: { status: 'PENDING', search: 'pay' },
        sort: { columnId: 'dueDate', direction: 'asc' },
        page: 2,
        pageSize: 25,
      }),
    ).toEqual({ status: 'PENDING', type: undefined, riskFlag: undefined, search: 'pay', sortBy: 'dueDate', sortDir: 'asc', page: 2, pageSize: 25 });
  });
});
