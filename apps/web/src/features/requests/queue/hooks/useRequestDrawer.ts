import { useCallback } from 'react';
import { useSearchParams } from 'react-router';
import { getParam, setParams } from '@ping/core/url';

const SELECTED = 'selected';

/**
 * The request open in the drawer, kept in the URL (?selected=id) so a refresh
 * or a shared link reopens it. (Focus returns to the request's row on close:
 * see RequestDrawer's finalFocus.)
 */
export function useRequestDrawer() {
  const [params, setSearchParams] = useSearchParams();
  const selected = getParam(params, SELECTED) || undefined;

  const open = useCallback((requestId: string) => setSearchParams((prev) => setParams(prev, { [SELECTED]: requestId })), [setSearchParams]);

  const close = useCallback(() => setSearchParams((prev) => setParams(prev, { [SELECTED]: undefined })), [setSearchParams]);

  return { selected, open, close };
}

export type RequestDrawer = ReturnType<typeof useRequestDrawer>;
