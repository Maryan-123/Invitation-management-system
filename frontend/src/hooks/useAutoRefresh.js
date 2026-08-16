import { useEffect, useRef } from 'react';

export const AUTO_REFRESH_INTERVAL_MS = 45;

const getIsDocumentVisible = () => (
  typeof document === 'undefined' || document.visibilityState === 'visible'
);

export function useAutoRefresh(callback, deps = [], options = {}) {
  const {
    enabled = true,
    intervalMs = AUTO_REFRESH_INTERVAL_MS,
    runImmediately = false,
    onlyWhenVisible = true,
  } = options;
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (!enabled) return undefined;

    let timeoutId;
    let stopped = false;

    const run = async () => {
      if (stopped) return;
      if (!onlyWhenVisible || getIsDocumentVisible()) {
        await callbackRef.current?.();
      }
      if (!stopped) {
        timeoutId = window.setTimeout(run, intervalMs);
      }
    };

    timeoutId = window.setTimeout(run, runImmediately ? 0 : intervalMs);

    return () => {
      stopped = true;
      window.clearTimeout(timeoutId);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, intervalMs, runImmediately, onlyWhenVisible, ...deps]);
}
