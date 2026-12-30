import { useDeferredValue, useMemo } from 'react';
import type { Board } from '../../data/types';
import { DEFAULT_SORT, type Filters, NO_FILTERS, type Sort, writeFilters } from '../../lib/filters';
import type { Place } from '../../lib/place';
import { search } from '../../lib/search';

// Only Fair order uses this: a new visit gets a new shuffle, and the same search keeps its order
// while someone works through it.
const VISIT = Math.random().toString(36).slice(2);
const NEAREST_SHOWN = 5;

interface Asked {
  filters: Filters;
  sort: Sort;
  place: Place | null;
  within: number | null;
}

/** Runs the search and the two side lists the board needs. */
export function useBoardResults(
  board: Board,
  now: number,
  { filters, sort, place, within }: Asked,
) {
  // Controls answer at once; the long list of cards follows a moment later.
  const shown = useDeferredValue(filters);
  const seed = `${VISIT}:${writeFilters(new URLSearchParams(), shown)}`;

  const results = useMemo(
    () => search(board, shown, sort, place, seed, now, within),
    [board, shown, sort, place, seed, now, within],
  );

  // The Facilities dropdown only offers places that fit everything else, distance included.
  const fits = useMemo(() => {
    const fitting = shown.facilities.length
      ? search(board, { ...shown, facilities: [] }, DEFAULT_SORT, place, seed, now, within)
      : results;
    return new Set(fitting.map((r) => r.facility.id));
  }, [board, shown, place, seed, now, within, results]);

  // When a search comes up empty, offer the closest places nobody has heard from lately: they may have room.
  const nearest = useMemo(() => {
    if (results.length) return [];
    const loose = {
      ...NO_FILTERS,
      types: shown.types,
      sex: shown.sex,
      levels: shown.levels,
      outside: shown.outside,
    };
    return search(board, loose, place ? 'distance' : DEFAULT_SORT, place, seed, now)
      .filter((r) => r.status === 'unknown')
      .slice(0, NEAREST_SHOWN);
  }, [results.length, board, shown, place, seed, now]);

  return { shown, results, fits, nearest };
}
