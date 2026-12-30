import { useDeferredValue, useEffect, useId, useMemo, useState, type FormEvent, type KeyboardEvent } from 'react';
import { findAddresses, loadStreets, type Address, type StreetFile } from '../lib/address';
import type { Sort } from '../lib/filters';
import type { Point } from '../lib/geo';
import { Info } from './Info';

export interface Place extends Point { label: string }
export const DISTANCES = [2, 5, 10, 25, 50];

interface Props {
  place: Place | null;
  onZip: (zip: string) => boolean;
  onAddress: (a: Address) => void;
  onLocate: (p: Point) => void;
  onClear: () => void;
  within: number | null;
  onWithin: (miles: number | null) => void;
  sort: Sort;
  onSort: (s: Sort) => void;
  view: 'list' | 'map';
  onView: (v: 'list' | 'map') => void;
}

export function PlaceBar({ place, onZip, onAddress, onLocate, onClear, within, onWithin, sort, onSort, view, onView }: Props) {
  const [text, setText] = useState('');
  const [note, setNote] = useState('');
  const [streets, setStreets] = useState<StreetFile | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const list = useId();

  const typed = useDeferredValue(text);
  const isZip = /^\d{0,5}$/.test(typed.trim());
  const matches = useMemo(() => (streets && !isZip ? findAddresses(streets, typed) : []), [streets, isZip, typed]);
  useEffect(() => setActive(-1), [typed]);

  const load = () => { loadStreets().then(setStreets, () => setNote('Address search didn’t load. Use a ZIP code.')); };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (/^\d{5}$/.test(value)) return onZip(value) ? undefined : setNote('That ZIP code isn’t in Pennsylvania.');
    const pick = matches[Math.max(active, 0)] ?? (value && findAddresses(await loadStreets().catch(() => ({ cities: {}, streets: [] })), value, 1)[0]);
    if (pick) return onAddress(pick);
    setNote(value ? 'No match in or near Allegheny County. Check the street name, or use a ZIP code.' : 'Enter an address or ZIP code.');
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !matches.length) return;
    e.preventDefault();
    setOpen(true);
    setActive((active + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
  };
  const locate = () => {
    setNote('Finding your location.');
    if (!navigator.geolocation) return setNote('This browser can’t share a location. Enter an address or ZIP code.');
    navigator.geolocation.getCurrentPosition(
      (p) => { setNote(''); onLocate({ lat: p.coords.latitude, lng: p.coords.longitude }); },
      () => setNote('Location is turned off for this page. Enter an address or ZIP code.'),
      { timeout: 10_000 },
    );
  };
  const showing = open && matches.length > 0;

  return (
    <div className="placebar">
      {place ? (
        <div className="near">
          <label className="sort">Within
            <select value={within ?? ''} onChange={(e) => onWithin(Number(e.target.value) || null)}>
              {DISTANCES.map((d) => <option key={d} value={d}>{d} miles</option>)}
              <option value="">Any distance</option>
            </select>
          </label>
          <span>of <b>{place.label}</b></span>
          <button type="button" className="link" onClick={onClear}>Clear location</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <div className="picker" onBlur={() => setOpen(false)}>
            <input
              id="place" type="text" autoComplete="off" value={text} placeholder="Address or ZIP code" aria-label="Address or ZIP code"
              role="combobox" aria-expanded={showing} aria-controls={list} aria-autocomplete="list" aria-describedby="place-note"
              aria-activedescendant={showing && active >= 0 ? `${list}-${active}` : undefined}
              onFocus={() => { load(); setOpen(true); }} onKeyDown={keys}
              onChange={(e) => { setText(e.target.value); setNote(''); setOpen(true); }}
            />
            <ul className="panel suggest" id={list} role="listbox" aria-label="Matching addresses" hidden={!showing}>
              {matches.map((m, i) => (
                <li key={m.label} id={`${list}-${i}`} role="option" aria-selected={i === active} onPointerDown={(e) => { e.preventDefault(); onAddress(m); }}>{m.label}</li>
              ))}
            </ul>
          </div>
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
            <option value="open">Most open beds</option>
            <option value="recent">Most recently updated</option>
          </select>
        </label>
        <Info label="How results are ordered">
          Fair order shows open programs first, then unknown or aging, then full. Inside each group the order is shuffled for every search,
          so large and small providers get the same chance to be seen. Miles are straight-line. A typed address stays in this browser.
        </Info>
        <div className="seg" role="group" aria-label="View">
          <button type="button" aria-pressed={view === 'list'} onClick={() => onView('list')}>List</button>
          <button type="button" aria-pressed={view === 'map'} onClick={() => onView('map')}>Map</button>
        </div>
      </div>
    </div>
  );
}
