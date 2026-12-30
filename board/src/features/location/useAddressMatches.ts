import { useCallback, useDeferredValue, useMemo, useState } from 'react';
import { findAddresses, loadStreets, type Address, type StreetFile } from '../../lib/address';

/**
 * Suggestions for what someone is typing. The street list is a big file, so it loads the first time
 * the box is used. Everything runs in the browser: a typed address is never sent anywhere.
 */
export function useAddressMatches(text: string, onLoadFailed: () => void) {
  const [streets, setStreets] = useState<StreetFile | null>(null);
  const typed = useDeferredValue(text);
  // Digits alone are a ZIP code in progress, not a street.
  const isZip = /^\d{0,5}$/.test(typed.trim());
  const matches = useMemo<Address[]>(
    () => (streets && !isZip ? findAddresses(streets, typed) : []),
    [streets, isZip, typed],
  );

  const load = useCallback(() => {
    loadStreets().then(setStreets, onLoadFailed);
  }, [onLoadFailed]);

  /** The best match for a finished entry, even if the suggestions haven't caught up yet. */
  const bestMatch = useCallback(async (value: string): Promise<Address | undefined> => {
    if (!value) return undefined;
    const file = await loadStreets().catch((): StreetFile => ({ cities: {}, streets: [] }));
    return findAddresses(file, value, 1)[0];
  }, []);

  return { typed, matches, load, bestMatch };
}
