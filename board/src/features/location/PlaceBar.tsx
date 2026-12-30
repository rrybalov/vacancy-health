import { useEffect, useRef, useState } from 'react';
import { FAIR_ORDER, type Sort } from '../../lib/filters';
import type { Place } from '../../lib/place';
import { Info } from '../../ui/Info';
import { AddressSearch } from './AddressSearch';
import { DistanceLimit } from './DistanceLimit';
import { SortSelect } from './SortSelect';
import { type View, ViewToggle } from './ViewToggle';
import './PlaceBar.css';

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

interface Props {
  location: BoardLocation;
  sort: Sort;
  onSort: (sort: Sort) => void;
  view: View;
  onView: (view: View) => void;
}

/**
 * Setting or clearing a location rebuilds this bar, which would drop the keyboard to the top of the page.
 * True when a keyboard user just did that, so the new bar takes the keyboard back.
 */
let keepKeyboard = false;
const usingKeyboard = () => document.activeElement?.matches(':focus-visible') ?? false;

/** The row above the results: set a location and distance on the left, sort and list/map on the right. */
export function PlaceBar({ location, sort, onSort, view, onView }: Props) {
  // What went wrong with the last address or ZIP code, if anything.
  const [note, setNote] = useState('');
  const { place } = location;

  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (keepKeyboard) bar.current?.querySelector<HTMLElement>('select, #place')?.focus();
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
    <div className="placebar" ref={bar}>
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
      <div className="sort-and-view">
        <SortSelect sort={sort} hasPlace={place != null} onChange={onSort} />
        <Info label="How results are ordered">
          Open first shows open programs, then unknown or aging, then full. Inside each group the
          most recently updated comes first.
          {FAIR_ORDER &&
            ' Fair order keeps the three groups and shuffles each one for every search, so large and small providers get the same chance to be seen.'}{' '}
          Miles are straight-line. A typed address stays in this browser.
        </Info>
        <ViewToggle view={view} onChange={onView} />
      </div>
    </div>
  );
}
