import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useBoard } from '../App';
import { FacilityCard } from '../components/FacilityCard';
import { FilterBar } from '../components/FilterBar';
import { Info } from '../components/Info';
import { DISTANCES, PlaceBar, type Place } from '../components/PlaceBar';
import zips from '../data/zips.json';
import { chips, NO_FILTERS, readFilters, writeFilters, type Filters, type Sort } from '../lib/filters';
import { plural } from '../lib/format';
import type { Point } from '../lib/geo';
import { search } from '../lib/search';

const BoardMap = lazy(() => import('../components/BoardMap'));
const ZIPS = zips as unknown as Record<string, [number, number] | undefined>;
const SORTS: Sort[] = ['fair', 'distance', 'open', 'recent'];
// A new visit gets a new shuffle; the same search keeps its order while someone works through it.
const VISIT = Math.random().toString(36).slice(2);
// A street address or browser location could be a client's home, so it never goes in the page address.
let privatePlace: Place | null = null;

export function BoardPage() {
  const { board, now } = useBoard();
  const [params, setParams] = useSearchParams();
  const [located, setLocated] = useState<Place | null>(privatePlace);
  const [selected, setSelected] = useState<string | null>(null);

  const key = params.toString();
  const inAddress = useMemo(() => readFilters(new URLSearchParams(key)), [key]);
  // The address updates a beat after a click, so controls show this copy and never flicker back.
  const [filters, setDraft] = useState(inAddress);
  useEffect(() => setDraft(inAddress), [inAddress]);
  const zip = params.get('zip') ?? '';
  const place = useMemo<Place | null>(() => {
    const at = ZIPS[zip];
    return at ? { label: zip, lat: at[0], lng: at[1] } : located;
  }, [zip, located]);
  const asked = params.get('sort') as Sort;
  const sort: Sort = SORTS.includes(asked) && (asked !== 'distance' || place) ? asked : 'fair';
  const asWithin = Number(params.get('within'));
  const within = place && DISTANCES.includes(asWithin) ? asWithin : null;
  const view = params.get('view') === 'map' ? 'map' : 'list';

  // Two quick clicks can both land before the address updates, so each change builds on the last one asked for.
  const latest = useRef(key);
  useEffect(() => { latest.current = key; }, [key]);
  const update = (change: (p: URLSearchParams) => URLSearchParams | void) => {
    const next = new URLSearchParams(latest.current);
    const result = change(next) ?? next;
    latest.current = result.toString();
    setParams(result, { replace: true, preventScrollReset: true, flushSync: true });
  };
  const setFilters = (next: Filters) => { setDraft(next); update((p) => writeFilters(p, next)); };
  const put = (k: string, v: string | null) => update((p) => { if (v) p.set(k, v); else p.delete(k); });

  // Controls answer at once; the long list of cards follows a moment later.
  const shown = useDeferredValue(filters);
  const seed = `${VISIT}:${writeFilters(new URLSearchParams(), shown)}`;
  const results = useMemo(() => search(board, shown, sort, place, seed, now, within), [board, shown, sort, place, seed, now, within]);
  // The Facilities list only offers places that fit everything else, distance included.
  const fits = useMemo(
    () => new Set((shown.facilities.length ? search(board, { ...shown, facilities: [] }, 'fair', place, seed, now, within) : results).map((r) => r.facility.id)),
    [board, shown, place, seed, now, within, results],
  );
  const open = results.filter((r) => r.status === 'open').length;
  const possible = results.filter((r) => r.possible.length).length;
  const active = chips(filters, (id) => board.facilities.find((f) => f.id === id)?.name ?? id);

  // When a search comes up empty, offer the closest places nobody has heard from lately: they may have room.
  const nearest = useMemo(
    () => (results.length ? [] : search(board, { ...NO_FILTERS, types: shown.types, sex: shown.sex, levels: shown.levels, outside: shown.outside }, place ? 'distance' : 'fair', place, seed, now).filter((r) => r.status === 'unknown').slice(0, 5)),
    [results.length, board, shown, place, seed, now],
  );
  const loosen = [within && 'Widen the distance', shown.openNow && 'Turn off Open now'].filter(Boolean).join(' or ').replace(/ or T/, ' or t') || 'Remove a filter above';

  const near = (p: Place) => { privatePlace = p; setLocated(p); update((q) => { q.delete('zip'); q.set('sort', 'distance'); q.set('within', '10'); }); };

  const pick = useCallback((id: string) => {
    setSelected(id);
    document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  }, []);

  const card = (r: (typeof results)[number]) => <FacilityCard key={r.facility.id} result={r} now={now} sex={shown.sex} referrals={board.referrals} selected={selected === r.facility.id} back={key} />;

  return (
    <>
      <h1 className="sr">Open beds and intake slots</h1>
      <FilterBar filters={filters} facilities={board.facilities} fits={fits} onChange={setFilters} />

      <div className="bar">
      <div className="results-head">
        <div className="answer">
          <p className="count" role="status"><b>{plural(results.length, 'facility', 'facilities')}, {open} open</b>
            {possible > 0 && <span>{possible} possible, not confirmed</span>}
          </p>
          <Info label="What the statuses mean">
            Open: the program said it has room. Full: it said it doesn’t. Unknown: no update in twice its usual window, so call to check.
            Aging: an update is due. Possible match: nobody has confirmed one of the things you filtered on. Requires and Takes: the standard LOCA criteria for each level, so ask the program about its own rules. More in Help.
          </Info>
        </div>
        {active.length > 0 && (
          <ul className="chips" aria-label="Active filters">
            {active.map((c) => <li key={c.key}><button type="button" onClick={() => setFilters(c.without)} aria-label={`Remove ${c.label}`}>{c.label}<span aria-hidden="true">×</span></button></li>)}
            <li><button type="button" className="link" onClick={() => setFilters(NO_FILTERS)}>Clear all, new client</button></li>
          </ul>
        )}
      </div>

      <PlaceBar
        key={place?.label ?? 'none'} place={place} within={within} sort={sort} view={view}
        onZip={(z) => { if (!ZIPS[z]) return false; update((p) => { p.set('zip', z); p.set('sort', 'distance'); p.set('within', '10'); }); return true; }}
        onAddress={near}
        onWithin={(m) => put('within', m ? String(m) : null)}
        onLocate={(p: Point) => near({ ...p, label: 'your location' })}
        onClear={() => { privatePlace = null; setLocated(null); update((p) => { p.delete('zip'); p.delete('within'); if (p.get('sort') === 'distance') p.delete('sort'); }); }}
        onSort={(s) => put('sort', s === 'fair' ? null : s)}
        onView={(v) => put('view', v === 'map' ? v : null)}
      />
      </div>

      {results.length === 0 && (
        <div className="empty">
          <p><b>Nothing fits all of these filters.</b> {loosen} to see more programs.</p>
          {nearest.length > 0 && <p>These are the closest programs with no recent update. Call to check.</p>}
        </div>
      )}
      <div className={view === 'map' ? 'split' : ''}>
        {view === 'map' && (
          <Suspense fallback={<div className="map"><p className="map-note">Loading the map.</p></div>}>
            <BoardMap results={results.length ? results : nearest} place={place} selected={selected} onPick={pick} />
          </Suspense>
        )}
        <div className="cards">
          {(results.length ? results : nearest).map(card)}</div>
      </div>
    </>
  );
}
