import { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';

type Change = (params: URLSearchParams) => URLSearchParams | void;

/**
 * The part of the page address after the "?", where the board keeps its filters so a search can be
 * bookmarked or sent to a colleague. Changes replace the current history entry instead of adding one,
 * so browser Back leaves the board instead of undoing one filter at a time.
 */
export function useAddressParams() {
  const [params, setParams] = useSearchParams();
  const key = params.toString();

  // Two quick clicks can both land before the address updates, so each change builds on the last one asked for.
  const latest = useRef(key);
  useEffect(() => {
    latest.current = key;
  }, [key]);

  const update = (change: Change) => {
    const next = new URLSearchParams(latest.current);
    const result = change(next) ?? next;
    latest.current = result.toString();
    setParams(result, { replace: true, preventScrollReset: true, flushSync: true });
  };

  /** Sets one value, or removes it when the value is empty. */
  const put = (name: string, value: string | null) =>
    update((p) => {
      if (value) p.set(name, value);
      else p.delete(name);
    });

  return { params, key, update, put };
}
