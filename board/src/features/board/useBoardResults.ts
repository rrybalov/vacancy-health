import { useCallback, useDeferredValue, useEffect, useMemo } from 'react';
import type { Board } from '../../data/types';
import { DEFAULT_SORT, type Filters, NO_FILTERS, type Sort, writeFilters } from '../../lib/filters';
import type { Place } from '../../lib/place';
import { holdOrder, type Result, sameOrder, search } from '../../lib/search';
import { useVisitState } from '../../lib/useVisitState';

// Only Fair order uses this: a new visit gets a new shuffle, and the same search keeps its order
// while someone works through it.
const VISIT = Math.random().toString(36).slice(2);
const NEAREST_SHOWN = 5;
const NONE: Result[] = [];
const idsOf = (list: Result[]) => list.map((r) => r.facility.id);

interface Asked {
  filters: Filters;
  sort: Sort;
  place: Place | null;
  within: number | null;
}

/** The cards that were on screen when a search was last asked for, in their order. */
interface Held {
  /** The search it belongs to. */
  asked: string;
  ids: string[];
  /** The places offered when that search found nothing. */
  nearest: string[];
}

/**
 * Runs the search and the two side lists the board needs.
 *
 * The list is taken when the search changes (filters, sort, location, distance, or a fresh page load)
 * and held until it changes again. A save, an Undo, a new count or the clock updates each card where it
 * stands, so nothing jumps under the person. `moved` says the held list is out of date, and `resort`
 * takes it again.
 */
export function useBoardResults(
  board: Board,
  now: number,
  { filters, sort, place, within }: Asked,
) {
  // Controls answer at once; the long list of cards follows a moment later.
  const shown = useDeferredValue(filters);
  const seed = `${VISIT}:${writeFilters(new URLSearchParams(), shown)}`;

  const fresh = useMemo(
    () => search(board, shown, sort, place, seed, now, within),
    [board, shown, sort, place, seed, now, within],
  );

  // Kept for the visit, so the list is also the same after a look at a facility page.
  const asked = [seed, sort, within, place?.lat, place?.lng].join('|');
  const [held, setHeld] = useVisitState<Held>('result order', () => ({
    asked: '',
    ids: [],
    nearest: [],
  }));
  const isNewSearch = held.asked !== asked;
  // That search found nothing, so the board offered the nearest places nobody has heard from.
  const offeredNearest = !isNewSearch && held.nearest.length > 0;

  // When a search comes up empty, offer the closest places nobody has heard from lately: they may have room.
  const nearby = useMemo(() => {
    if (fresh.length && !offeredNearest) return NONE;
    const loose = {
      ...NO_FILTERS,
      types: shown.types,
      sex: shown.sex,
      levels: shown.levels,
      outside: shown.outside,
    };
    return search(board, loose, place ? 'distance' : DEFAULT_SORT, place, seed, now);
  }, [fresh.length, offeredNearest, board, shown, place, seed, now]);
  const freshNearest = useMemo(
    () =>
      fresh.length ? NONE : nearby.filter((r) => r.status === 'unknown').slice(0, NEAREST_SHOWN),
    [fresh.length, nearby],
  );

  const take = useCallback(
    () => setHeld({ asked, ids: idsOf(fresh), nearest: idsOf(freshNearest) }),
    [asked, fresh, freshNearest, setHeld],
  );
  useEffect(() => {
    if (isNewSearch) take();
  }, [isNewSearch, take]);

  const results = useMemo(() => {
    if (isNewSearch) return fresh;
    // Something fits now, but the cards on screen are the nearest places. They stay until asked.
    if (offeredNearest) return NONE;
    // A held card that no longer fits Open now is looked up without it, so it stays where it is.
    const fits = new Set(idsOf(fresh));
    const gone = shown.openNow && held.ids.some((id) => !fits.has(id));
    const loose = gone
      ? search(board, { ...shown, openNow: false }, sort, place, seed, now, within)
      : NONE;
    return holdOrder(fresh, loose, held.ids);
  }, [isNewSearch, offeredNearest, fresh, held.ids, board, shown, sort, place, seed, now, within]);

  const nearest = useMemo(() => {
    if (isNewSearch || !offeredNearest) return freshNearest;
    // The same places as before, whatever their status is now.
    return holdOrder(NONE, nearby, held.nearest);
  }, [isNewSearch, offeredNearest, freshNearest, nearby, held.nearest]);

  const moved =
    !isNewSearch &&
    !sameOrder(results.length ? results : nearest, fresh.length ? fresh : freshNearest);

  // The Facilities dropdown only offers places that fit everything else, distance included.
  const fits = useMemo(() => {
    const fitting = shown.facilities.length
      ? search(board, { ...shown, facilities: [] }, DEFAULT_SORT, place, seed, now, within)
      : fresh;
    return new Set(idsOf(fitting));
  }, [board, shown, place, seed, now, within, fresh]);

  return { shown, results, fits, nearest, moved, resort: take };
}
