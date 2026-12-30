import { Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBoard } from '../../app/BoardContext';
import { usePageTitle } from '../../app/usePageTitle';
import {
  chips,
  type Filters,
  FOLD_FILTERS_ON_PHONES,
  NO_FILTERS,
  outOfSight,
} from '../../lib/filters';
import type { Result } from '../../lib/search';
import { ONE_COLUMN, PHONE, useMediaQuery } from '../../lib/useMediaQuery';
import { useVisitState } from '../../lib/useVisitState';
import { SkipLink } from '../../ui/SkipLink';
import { FacilityCard } from '../facility/FacilityCard';
import { FilterBar } from '../filters/FilterBar';
import { PlaceFilter } from '../location/PlaceFilter';
import { SortBar } from '../location/SortBar';
import { BoardMap } from '../map/lazy';
import { EmptyResults } from './EmptyResults';
import { FilterChips } from './FilterChips';
import { OrderChanged } from './OrderChanged';
import { PossibleMatches } from './PossibleMatches';
import { ResultsSummary } from './ResultsSummary';
import { useBoardResults } from './useBoardResults';
import { useBoardView } from './useBoardView';
import './BoardPage.css';

/** The main screen: filters, a line that sums up the results, then one card per facility, with an optional map. */
export function BoardPage() {
  const { board, now, say } = useBoard();
  usePageTitle('Open beds and intake slots');
  const view = useBoardView();
  const { filters, location } = view;
  const { shown, results, fits, nearest, moved, resort } = useBoardResults(board, now, {
    ...view,
    ...location,
  });
  const listed = results.length ? results : nearest;
  // Confirmed matches come first, so the first possible one starts the second group.
  const firstPossible = results.findIndex((r) => r.possible.length > 0);
  const possibleCount = firstPossible < 0 ? 0 : results.length - firstPossible;

  // "More filters" starts closed, so the results stay near the top, and a filter that is on in there
  // shows as a chip. Once someone opens or closes it, it stays that way for the visit, so the page is
  // the same height when they come back from a facility page.
  const [showMore, setShowMore] = useVisitState('more filters', () => false);
  const on = useMemo(
    () => chips(filters, (id) => board.facilities.find((f) => f.id === id)?.name ?? id),
    [filters, board.facilities],
  );

  // On a phone the filter box folds to one row once a search is set, so the first count shows without
  // scrolling. It starts open when nothing is set yet, and stays how the person left it for the visit.
  const phone = useMediaQuery(PHONE);
  const { place, within } = location;
  const [boxOpen, setBoxOpen] = useVisitState('filter box', () => !on.length && !place);
  const canFold = FOLD_FILTERS_ON_PHONES && phone;
  const folded = canFold && !boxOpen;
  const near =
    place && (within ? `Within ${within} miles of ${place.label}` : `Near ${place.label}`);
  const summary = [...on.map((chip) => chip.label), ...(near ? [near] : [])].join(', ');

  // One press clears a whole search, so the message that says so can put it back.
  // The offer ends when a filter changes again or the person leaves the board.
  const endOffer = useRef<() => void>(undefined);
  useEffect(() => () => endOffer.current?.(), []);
  const setFilters = (next: Filters) => {
    endOffer.current?.();
    view.setFilters(next);
  };
  const clearAll = () => {
    const before = filters;
    const wasOpen = boxOpen;
    setFilters(NO_FILTERS);
    // A new client starts with the filters in front of them.
    setBoxOpen(true);
    endOffer.current = say('Filters cleared.', {
      undo: () => {
        view.setFilters(before);
        setBoxOpen(wasOpen);
        say('Filters put back.');
      },
    });
  };

  // The facility picked on the map. Its card scrolls into view with an outline.
  const [selected, setSelected] = useState<string | null>(null);
  const pick = useCallback((id: string) => {
    setSelected(id);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(`card-${id}`)
      ?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
  }, []);

  // Side by side, the cards are on the left and come first. Stacked, the map is on top and comes first.
  const mapFirst = useMediaQuery(ONE_COLUMN);
  const map = view.view === 'map' && (
    <Suspense
      fallback={
        <div className="map">
          <p className="map-note">Loading the map.</p>
        </div>
      }
    >
      <BoardMap results={listed} place={location.place} selected={selected} onPick={pick} />
    </Suspense>
  );

  const card = (result: Result) => (
    <FacilityCard
      key={result.facility.id}
      result={result}
      now={now}
      sex={shown.sex}
      referrals={board.referrals}
      selected={selected === result.facility.id}
      back={view.key}
    />
  );

  return (
    <>
      <h1 className="sr">Open beds and intake slots</h1>
      <SkipLink to="results">Skip the filters, go to the results</SkipLink>
      <FilterBar
        filters={filters}
        facilities={board.facilities}
        fits={fits}
        onChange={setFilters}
        showMore={showMore}
        onShowMore={setShowMore}
        // The key starts the filter over when the location changes, which clears what was typed.
        place={<PlaceFilter key={location.place?.label ?? 'none'} location={location} />}
        fold={
          canFold
            ? {
                folded,
                onFold: (fold) => setBoxOpen(!fold),
                summary: summary || 'None set',
                found: results.length,
              }
            : undefined
        }
      />

      <div className="results-bar">
        <div className="results-head">
          <ResultsSummary results={results} />
          <FilterChips
            // The folded row already names every filter, so none needs a chip of its own.
            hidden={folded ? [] : outOfSight(on, showMore)}
            on={on.length}
            onChange={setFilters}
            onClearAll={clearAll}
          />
        </div>
        <SortBar
          sort={view.sort}
          hasPlace={location.place != null}
          onSort={view.setSort}
          view={view.view}
          onView={view.setView}
        />
        <OrderChanged moved={moved} onResort={resort} />
      </div>

      {results.length === 0 && (
        <EmptyResults
          hasDistanceLimit={location.within != null}
          openNow={shown.openNow}
          hasNearest={nearest.length > 0}
        />
      )}

      <div className={view.view === 'map' ? 'map-split' : undefined}>
        {mapFirst && map}
        <div className="cards" id="results">
          {listed.map((result, i) =>
            i === firstPossible ? (
              <Fragment key={result.facility.id}>
                <PossibleMatches count={possibleCount} />
                {card(result)}
              </Fragment>
            ) : (
              card(result)
            ),
          )}
        </div>
        {!mapFirst && map}
      </div>
    </>
  );
}
