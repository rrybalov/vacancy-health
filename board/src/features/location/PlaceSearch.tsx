import { useEffect, useRef, useState } from 'react';
import type { Place } from '../../lib/place';
import { AddressSearch } from './AddressSearch';
import { DistanceLimit } from './DistanceLimit';
import './PlaceSearch.css';

/** Where the search is centered, and the ways to change it. */
export interface BoardLocation {
  place: Place | null;
  /** The distance limit in miles. null means any distance. */
  within: number | null;
  /** Returns false when the ZIP code isn't in Pennsylvania. */
  setZip: (zip: string) => boolean;
  setPlace: (place: Place) => void;
  setWithin: (miles: number | null) => void;
  clear: () => void;
}

/**
 * Setting or clearing a location rebuilds this component, which would drop the keyboard to the top of the page.
 * True when a keyboard user just did that, so the new one takes the keyboard back.
 */
let keepKeyboard = false;
const usingKeyboard = () => document.activeElement?.matches(':focus-visible') ?? false;

/**
 * Where to search from: an address or ZIP code, then a distance limit once one is set.
 * It has its own place on the results row, apart from the filter box. Ross chose this: don't merge the two.
 */
export function PlaceSearch({ location }: { location: BoardLocation }) {
  // What went wrong with the last address or ZIP code, if anything.
  const [note, setNote] = useState('');
  const { place } = location;

  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (keepKeyboard) box.current?.querySelector<HTMLElement>('select, #place')?.focus();
    keepKeyboard = false;
  }, []);
  const setZip = (zip: string) => {
    const found = location.setZip(zip);
    keepKeyboard = found && usingKeyboard();
    return found;
  };
  const setPlace: BoardLocation['setPlace'] = (next) => {
    keepKeyboard = usingKeyboard();
    location.setPlace(next);
  };
  const clear = () => {
    keepKeyboard = usingKeyboard();
    location.clear();
  };

  return (
    <div className="place-search" role="group" aria-label="Location" ref={box}>
      {place ? (
        <DistanceLimit
          place={place}
          within={location.within}
          onWithin={location.setWithin}
          onClear={clear}
        />
      ) : (
        <AddressSearch onZip={setZip} onPlace={setPlace} onNote={setNote} />
      )}
      <p id="place-note" className="place-note" role="status">
        {note}
      </p>
    </div>
  );
}
