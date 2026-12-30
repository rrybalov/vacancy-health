import { useState } from 'react';
import type { Sort } from '../../lib/filters';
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

/** The row above the results: set a location and distance on the left, sort and list/map on the right. */
export function PlaceBar({ location, sort, onSort, view, onView }: Props) {
  // What went wrong with the last address or ZIP code, if anything.
  const [note, setNote] = useState('');
  const { place } = location;

  return (
    <div className="placebar">
      {place ? (
        <DistanceLimit
          place={place}
          within={location.within}
          onWithin={location.setWithin}
          onClear={location.clear}
        />
      ) : (
        <AddressSearch onZip={location.setZip} onPlace={location.setPlace} onNote={setNote} />
      )}
      <p id="place-note" className="place-note" role="status">
        {note}
      </p>
      <div className="sort-and-view">
        <SortSelect sort={sort} hasPlace={place != null} onChange={onSort} />
        <Info label="How results are ordered">
          Fair order shows open programs first, then unknown or aging, then full. Inside each group
          the order is shuffled for every search, so large and small providers get the same chance
          to be seen. Miles are straight-line. A typed address stays in this browser.
        </Info>
        <ViewToggle view={view} onChange={onView} />
      </div>
    </div>
  );
}
