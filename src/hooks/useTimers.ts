import { useCallback, useEffect, useRef } from 'react';

/**
 * Returns schedule(fn, ms): a setTimeout that is cancelled automatically
 * when the screen unmounts (e.g. the player clicks "Back to title" mid-animation).
 */
export function useTimers() {
  const ids = useRef<number[]>([]);

  useEffect(
    () => () => {
      ids.current.forEach((id) => window.clearTimeout(id));
      ids.current = [];
    },
    [],
  );

  return useCallback((fn: () => void, ms: number) => {
    ids.current.push(window.setTimeout(fn, ms));
  }, []);
}
