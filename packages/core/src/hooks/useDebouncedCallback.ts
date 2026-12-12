import { useEffect, useMemo, useRef } from 'react';

export type DebouncedFunction<Args extends unknown[]> = ((...args: Args) => void) & { cancel: () => void };

/**
 * Runs `callback` once `delayMs` have passed without another call (with the
 * last arguments). Always uses the latest `callback`, keeps a stable identity,
 * and cancels on unmount.
 */
export function useDebouncedCallback<Args extends unknown[]>(callback: (...args: Args) => void, delayMs: number): DebouncedFunction<Args> {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const debounced = useMemo(() => {
    const fn = (...args: Args) => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => callbackRef.current(...args), delayMs);
    };
    return Object.assign(fn, { cancel: () => clearTimeout(timer.current) });
  }, [delayMs]);

  useEffect(() => debounced.cancel, [debounced]);

  return debounced;
}
