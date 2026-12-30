import { useState, type FormEvent } from 'react';
import type { Sort } from '../lib/filters';
import type { Point } from '../lib/geo';
import { Info } from './Info';

export interface Place extends Point { label: string }

interface Props {
  place: Place | null;
  onZip: (zip: string) => boolean;
  onLocate: (p: Point) => void;
  onClear: () => void;
  sort: Sort;
  onSort: (s: Sort) => void;
  view: 'list' | 'map';
  onView: (v: 'list' | 'map') => void;
}

export function PlaceBar({ place, onZip, onLocate, onClear, sort, onSort, view, onView }: Props) {
  const [zip, setZip] = useState('');
  const [note, setNote] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (onZip(zip.trim())) { setNote(''); setZip(''); } else setNote('Enter a 5-digit ZIP code in Pennsylvania.');
  };
  const locate = () => {
    setNote('Finding your location.');
    if (!navigator.geolocation) return setNote('This browser can’t share a location. Use a ZIP code.');
    navigator.geolocation.getCurrentPosition(
      (p) => { setNote(''); onLocate({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => setNote('Location is turned off for this page. Use a ZIP code.'),
      { timeout: 10_000 },
    );
  };

  return (
    <div className="placebar">
      {place ? (
        <p className="near">Near <b>{place.label}</b><button type="button" className="link" onClick={onClear}>Clear location</button></p>
      ) : (
        <form onSubmit={submit}>
          <input id="zip" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={zip} onChange={(e) => setZip(e.target.value)} placeholder="ZIP code" aria-label="ZIP code to measure distance from" aria-describedby="place-note" />
          <button type="submit" className="control">Set</button>
          <button type="button" className="link" onClick={locate}>Use my location</button>
        </form>
      )}
      <p id="place-note" className="note" role="status">{note}</p>
      <div className="placebar-end">
        <label className="sort">Sort
          <select value={sort} onChange={(e) => onSort(e.target.value as Sort)}>
            <option value="fair">Fair order</option>
            <option value="distance" disabled={!place}>Closest{place ? '' : ' (set a location)'}</option>
            <option value="open">Most open spaces</option>
            <option value="recent">Most recently updated</option>
          </select>
        </label>
        <Info label="How results are ordered">
          Fair order shows open programs first, then unknown or aging, then full. Confirmed matches come before possible ones.
          Equal matches are shuffled for each search, so large and small providers get the same chance to be seen. Distances are straight-line.
        </Info>
        <div className="seg" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'list'} onClick={() => onView('list')}>List</button>
          <button type="button" aria-pressed={view === 'map'} onClick={() => onView('map')}>Map</button>
        </div>
      </div>
    </div>
  );
}
