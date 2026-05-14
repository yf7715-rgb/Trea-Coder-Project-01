import { useEffect, useCallback } from 'react';

const REFRESH_PREFIX = 'app:refresh:';
const REFRESH_EVENT = 'app-refresh-event';

export function emitRefresh(key: string) {
  if (typeof window === 'undefined') return;
  const timestamp = Date.now();
  window.localStorage.setItem(`${REFRESH_PREFIX}${key}`, String(timestamp));
  window.localStorage.removeItem(`${REFRESH_PREFIX}${key}`);
  window.dispatchEvent(new CustomEvent(REFRESH_EVENT, { detail: { key } }));
}

export function useRefreshListener(key: string, onRefresh: () => void) {
  const storageHandler = useCallback(
    (event: StorageEvent) => {
      if (event.key?.startsWith(REFRESH_PREFIX)) {
        const refreshKey = event.key.substring(REFRESH_PREFIX.length);
        if (refreshKey === key || refreshKey === '*') {
          onRefresh();
        }
      }
    },
    [key, onRefresh]
  );

  const customEventHandler = useCallback(
    (event: Event) => {
      const customEvent = event as CustomEvent;
      if (customEvent.detail?.key === key || customEvent.detail?.key === '*') {
        onRefresh();
      }
    },
    [key, onRefresh]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('storage', storageHandler);
    window.addEventListener(REFRESH_EVENT, customEventHandler);
    return () => {
      window.removeEventListener('storage', storageHandler);
      window.removeEventListener(REFRESH_EVENT, customEventHandler);
    };
  }, [storageHandler, customEventHandler]);
}
