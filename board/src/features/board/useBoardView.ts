import { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SORT,
  type Filters,
  readFilters,
  type Sort,
  SORTS,
  writeFilters,
} from '../../lib/filters';
import { DISTANCES, type Place, placeForZip, STARTING_DISTANCE } from '../../lib/place';
import type { BoardLocation } from '../location/PlaceFilter';
import type { View } from '../location/ViewToggle';
import { useAddressParams } from './useAddressParams';

// A street address or browser location could be a client's home, so it never goes in the page address.
// It is remembered here instead, so it is still set after a visit to a facility page.
let privatePlace: Place | null = null;

/**
 * Everything the person has chosen on the board: filters, location, distance, sort, and list or map.
 * All of it lives in the page address except a typed address or browser location.
 */
export function useBoardView() {
  const { params, key, update, put } = useAddressParams();

  // Filters. The address updates a beat after a click, so controls show this copy and never flicker back.
  const inAddress = useMemo(() => readFilters(new URLSearchParams(key)), [key]);
  const [filters, setDraft] = useState(inAddress);
  useEffect(() => setDraft(inAddress), [inAddress]);
  const setFilters = (next: Filters) => {
    setDraft(next);
    update((p) => writeFilters(p, next));
  };

  // Location: a ZIP code from the address, otherwise the private place.
  const [located, setLocated] = useState<Place | null>(privatePlace);
  const zip = params.get('zip') ?? '';
  const place = useMemo(() => placeForZip(zip) ?? located, [zip, located]);
  const askedWithin = Number(params.get('within'));
  const within = place && DISTANCES.includes(askedWithin) ? askedWithin : null;

  // A new location starts sorted by distance, with the usual limit.
  const startNearby = (p: URLSearchParams) => {
    p.set('sort', 'distance');
    p.set('within', String(STARTING_DISTANCE));
  };
  const location: BoardLocation = {
    place,
    within,
    setZip: (next) => {
      if (!placeForZip(next)) return false;
      update((p) => {
        p.set('zip', next);
        startNearby(p);
      });
      return true;
    },
    setPlace: (next) => {
      privatePlace = next;
      setLocated(next);
      update((p) => {
        p.delete('zip');
        startNearby(p);
      });
    },
    setWithin: (miles) => put('within', miles ? String(miles) : null),
    clear: () => {
      privatePlace = null;
      setLocated(null);
      update((p) => {
        p.delete('zip');
        p.delete('within');
        if (p.get('sort') === 'distance') p.delete('sort');
      });
    },
  };

  // Sort. "Closest" only means something once there is a place to measure from.
  const askedSort = params.get('sort') as Sort;
  const sort: Sort =
    SORTS.includes(askedSort) && (askedSort !== 'distance' || place) ? askedSort : DEFAULT_SORT;
  const setSort = (next: Sort) => put('sort', next === DEFAULT_SORT ? null : next);

  const view: View = params.get('view') === 'map' ? 'map' : 'list';
  const setView = (next: View) => put('view', next === 'map' ? next : null);

  return { key, filters, setFilters, location, sort, setSort, view, setView };
}
