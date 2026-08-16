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

    const run = async () => {
      if (!onlyWhenActive || appStateRef.current === 'active') {
        await callbackRef.current();
      }
    };

    run();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, onlyWhenActive, ...deps]);
}
