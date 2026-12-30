import { useCallback, useState } from 'react';

const kept = new Map<string, unknown>();

/**
 * Like useState, but the value outlives the screen for as long as the page stays loaded.
 * For what someone opened or closed on a screen, so it is the same when they come back to it
 * and nothing has moved under them.
 */
export function useVisitState<T>(key: string, start: () => T): [T, (next: T) => void] {
  const [value, setValue] = useState<T>(() => {
    if (!kept.has(key)) kept.set(key, start());
    return kept.get(key) as T;
  });
  const set = useCallback(
    (next: T) => {
      kept.set(key, next);
      setValue(next);
    },
    [key],
  );
  return [value, set];
}
