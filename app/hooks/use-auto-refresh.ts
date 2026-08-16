import { useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

export const AUTO_REFRESH_INTERVAL_MS = 45;

type AutoRefreshOptions = {
  enabled?: boolean;
  intervalMs?: number;
  runImmediately?: boolean;
  onlyWhenActive?: boolean;
};

export function useAutoRefresh(
  callback: () => void | Promise<void>,
  deps: unknown[] = [],
  options: AutoRefreshOptions = {},
) {
  const {
    enabled = true,
    intervalMs = AUTO_REFRESH_INTERVAL_MS,
    runImmediately = false,
    onlyWhenActive = true,
  } = options;
  const callbackRef = useRef(callback);
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      appStateRef.current = nextState;
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    let timeoutId: ReturnType<typeof setTimeout>;
    let stopped = false;

    const run = async () => {
      if (stopped) return;
      if (!onlyWhenActive || appStateRef.current === 'active') {
        await callbackRef.current();
      }
      if (!stopped) {
        timeoutId = setTimeout(run, intervalMs);
      }
    };

    timeoutId = setTimeout(run, runImmediately ? 0 : intervalMs);

    return () => {
      stopped = true;
      clearTimeout(timeoutId);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, intervalMs, runImmediately, onlyWhenActive, ...deps]);
}
