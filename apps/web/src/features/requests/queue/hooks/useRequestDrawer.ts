import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { getParam, setParams } from '@ping/core/url';

const SELECTED = 'selected';

/**
 * The request open in the drawer, kept in the URL (?selected=id) so a refresh
 * or a shared link reopens it. Closing returns focus to the request's link in
 * the queue, where the reviewer came from.
 */
export function useRequestDrawer() {
  const [params, setSearchParams] = useSearchParams();
  const selected = getParam(params, SELECTED) || undefined;

  const open = useCallback((requestId: string) => setSearchParams((prev) => setParams(prev, { [SELECTED]: requestId })), [setSearchParams]);

  const close = useCallback(() => {
    setSearchParams((prev) => setParams(prev, { [SELECTED]: undefined }));
    if (selected) {
      // After the drawer unmounts, so its own focus handling has finished.
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-request-link="${CSS.escape(selected)}"]`)?.focus());
    }
  }, [setSearchParams, selected]);

  return { selected, open, close };
}

export type RequestDrawer = ReturnType<typeof useRequestDrawer>;
