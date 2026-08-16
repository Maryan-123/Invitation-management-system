import { useEffect, useRef } from 'react';

export const AUTO_REFRESH_INTERVAL_MS = 45;

const getIsDocumentVisible = () => (
  typeof document === 'undefined' || document.visibilityState === 'visible'
);

export function useAutoRefresh(callback, deps = [], options = {}) {
  const {
    enabled = true,
    onlyWhenVisible = true,
  } = options;
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    const run = async () => {
      if (!onlyWhenVisible || getIsDocumentVisible()) {
        await callbackRef.current?.();
      }
    };

    run();

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, onlyWhenVisible, ...deps]);
}
