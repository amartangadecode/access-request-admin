import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDebouncedCallback } from './useDebouncedCallback';

describe('useDebouncedCallback', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const setup = (delay = 300) => {
    const callback = vi.fn();
    const hook = renderHook(({ cb, ms }) => useDebouncedCallback(cb, ms), { initialProps: { cb: callback, ms: delay } });
    return { callback, ...hook };
  };

  it('runs only after the delay has passed without another call', () => {
    const { result, callback } = setup();
    act(() => result.current('a'));
    act(() => vi.advanceTimersByTime(299));
    expect(callback).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(callback).toHaveBeenCalledWith('a');
  });

  it('a burst runs once, with the last arguments', () => {
    const { result, callback } = setup();
    act(() => {
      result.current('p');
      vi.advanceTimersByTime(200);
      result.current('pa');
      vi.advanceTimersByTime(200);
      result.current('pay');
    });
    act(() => vi.runAllTimers());
    expect(callback).toHaveBeenCalledTimes(1);
    expect(callback).toHaveBeenCalledWith('pay');
  });

  it('cancel drops the pending call', () => {
    const { result, callback } = setup();
    act(() => result.current('a'));
    act(() => result.current.cancel());
    act(() => vi.runAllTimers());
    expect(callback).not.toHaveBeenCalled();
  });



  it('calls the latest callback, not the one from the render that scheduled it', () => {
    const { result, rerender, callback } = setup();
    const latest = vi.fn();
    act(() => result.current('a'));
    rerender({ cb: latest, ms: 300 });
    act(() => vi.runAllTimers());
    expect(callback).not.toHaveBeenCalled();
    expect(latest).toHaveBeenCalledWith('a');
  });

  it('keeps a stable identity across renders while the delay is unchanged', () => {
    const { result, rerender, callback } = setup();
    const first = result.current;
    rerender({ cb: callback, ms: 300 });
    expect(result.current).toBe(first);
  });

  it('cancels the pending call on unmount', () => {
    const { result, unmount, callback } = setup();
    act(() => result.current('a'));
    unmount();
    act(() => vi.runAllTimers());
    expect(callback).not.toHaveBeenCalled();
  });
});
