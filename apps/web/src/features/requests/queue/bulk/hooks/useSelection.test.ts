import type { AccessRequest } from '@ping/api-client/access-requests';
import type { ListResult } from '@ping/core/composite/QueryTable';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { makeRequest } from '../../../../../../test/fixtures';
import { useSelection } from './useSelection';

const a = makeRequest({ requestId: 'a' });
const b = makeRequest({ requestId: 'b' });
const decided = makeRequest({ requestId: 'd', status: 'APPROVED' });
const page = (...rows: AccessRequest[]): ListResult<AccessRequest> => ({ rows, total: rows.length });

function setup(data = page(a, b, decided), viewKey = 'v1') {
  return renderHook(({ d, k }) => useSelection(d, k), { initialProps: { d: data, k: viewKey } });
}

describe('useSelection', () => {
  it('only pending rows are selectable', () => {
    const { result } = setup();
    expect(result.current.isSelectable(a)).toBe(true);
    expect(result.current.isSelectable(decided)).toBe(false);
  });

  it('selectedRows are the selected rows of the current page; clear empties it', () => {
    const { result } = setup();
    act(() => result.current.select(new Set(['b'])));
    expect(result.current.selectedRows).toEqual([b]);
    act(() => result.current.clear());
    expect(result.current.selectedRows).toEqual([]);
  });

  it('a new view clears the selection', () => {
    const { result, rerender } = setup();
    act(() => result.current.select(new Set(['a', 'b'])));
    rerender({ d: page(a, b, decided), k: 'v2' });
    expect(result.current.selectedIds.size).toBe(0);
  });

  it('fresh rows drop rows that are no longer pending', () => {
    const { result, rerender } = setup();
    act(() => result.current.select(new Set(['a', 'b'])));
    rerender({ d: page({ ...a, status: 'DENIED' }, b, decided), k: 'v1' });
    expect([...result.current.selectedIds]).toEqual(['b']);
  });
});
