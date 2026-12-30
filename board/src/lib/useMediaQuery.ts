import { useCallback, useSyncExternalStore } from 'react';

/**
 * Whether a CSS media query matches right now, such as '(max-width: 900px)'.
 * For the few places where a narrow screen needs things in a different order: the order is changed
 * in the page itself, not only in the styles, so the keyboard and screen readers follow what is seen (WCAG 2.4.3).
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (changed: () => void) => {
      const media = matchMedia(query);
      media.addEventListener('change', changed);
      return () => media.removeEventListener('change', changed);
    },
    [query],
  );
  return useSyncExternalStore(subscribe, () => matchMedia(query).matches);
}

/** Phones. Matches the 640px rules in the styles. */
export const PHONE = '(max-width: 640px)';

/** Tablets and phones: one column. Matches the 900px rules in the styles. */
export const ONE_COLUMN = '(max-width: 900px)';
