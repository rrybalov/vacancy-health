import { Fragment, Suspense, useCallback, useState } from 'react';
import { useBoard } from '../../app/BoardContext';
import { usePageTitle } from '../../app/usePageTitle';
import type { Result } from '../../lib/search';
import { ONE_COLUMN, useMediaQuery } from '../../lib/useMediaQuery';
import { SkipLink } from '../../ui/SkipLink';
import { FacilityCard } from '../facility/FacilityCard';
import { FilterBar } from '../filters/FilterBar';
import { PlaceBar } from '../location/PlaceBar';
import { BoardMap } from '../map/lazy';
import { EmptyResults } from './EmptyResults';
import { FilterChips } from './FilterChips';
import { PossibleMatches } from './PossibleMatches';
import { ResultsSummary } from './ResultsSummary';
import { useBoardResults } from './useBoardResults';
import { useBoardView } from './useBoardView';
import './BoardPage.css';

/** The main screen: filters, a line that sums up the results, then one card per facility, with an optional map. */
export function BoardPage() {
  const { board, now } = useBoard();
  usePageTitle('Open beds and intake slots');
  const view = useBoardView();
  const { filters, location } = view;
  const { shown, results, fits, nearest } = useBoardResults(board, now, { ...view, ...location });
  const listed = results.length ? results : nearest;
  // Confirmed matches come first, so the first possible one starts the second group.
  const firstPossible = results.findIndex((r) => r.possible.length > 0);
  const possibleCount = firstPossible < 0 ? 0 : results.length - firstPossible;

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
        onChange={view.setFilters}
      />

      <div className="results-bar">
        <div className="results-head">
          <ResultsSummary results={results} />
          <FilterChips filters={filters} facilities={board.facilities} onChange={view.setFilters} />
        </div>
        {/* The key starts the bar over when the location changes, which clears what was typed. */}
        <PlaceBar
          key={location.place?.label ?? 'none'}
          location={location}
          sort={view.sort}
          onSort={view.setSort}
          view={view.view}
          onView={view.setView}
        />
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
