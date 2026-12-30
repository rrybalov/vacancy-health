import { type ReactNode, useEffect, useRef } from 'react';
import type { Facility } from '../../data/types';
import { type Filters, moreCount, OPTIONS } from '../../lib/filters';
import { plural } from '../../lib/format';
import { PHONE, useMediaQuery } from '../../lib/useMediaQuery';
import { PillChoice } from '../../ui/PillChoice';
import { Switch } from '../../ui/Switch';
import { FacilityPicker } from './FacilityPicker';
import { FacilityTypeFilter } from './FacilityTypeFilter';
import { LevelPicker } from './LevelPicker';
import { MoreFilters } from './MoreFilters';
import './FilterBar.css';

interface Props {
  filters: Filters;
  facilities: Facility[];
  /** Facilities that fit everything else picked. */
  fits: Set<string>;
  onChange: (next: Filters) => void;
  /** Whether everything behind "More filters" is showing. */
  showMore: boolean;
  onShowMore: (show: boolean) => void;
  /** The "Near" filter: where to search from. */
  place: ReactNode;
  /** On a phone the box can fold to one row. Left out, it never folds. */
  fold?: {
    folded: boolean;
    onFold: (folded: boolean) => void;
    /** What is on, in a few words, for the folded row. */
    summary: string;
    /** How many facilities the search found, for the button that folds the box. */
    found: number;
  };
}

/**
 * The white box of filters at the top of the board.
 * Row 1: facility type. Row 2: sex, level of care, facilities, where to search from, open now.
 * Behind a link: everything else.
 *
 * On a phone it can fold to one row, "Filters: Detox, Female. Change", so the results start near the
 * top of the screen (FOLD_FILTERS_ON_PHONES in lib/filters.ts).
 */
export function FilterBar({
  filters,
  facilities,
  fits,
  onChange,
  showMore,
  onShowMore,
  place,
  fold,
}: Props) {
  const phone = useMediaQuery(PHONE);

  // Folding or opening takes away the button that was pressed. The keyboard goes to the folded row,
  // or to the first filter in the open box.
  const box = useRef<HTMLElement>(null);
  const pressed = useRef(false);
  const folded = fold?.folded ?? false;
  useEffect(() => {
    if (pressed.current) box.current?.querySelector<HTMLElement>('button')?.focus();
    pressed.current = false;
  }, [folded]);
  const setFolded = (next: boolean) => {
    pressed.current = true;
    fold?.onFold(next);
  };

  const moreOn =
    moreCount(filters) + (phone ? filters.levels.length + filters.facilities.length : 0);
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change });

  // On a phone the two dropdowns move behind "More filters", so the box is four short rows.
  const pickers = (
    <>
      <LevelPicker selected={filters.levels} onChange={(levels) => set({ levels })} />
      <FacilityPicker
        facilities={facilities}
        fits={fits}
        selected={filters.facilities}
        onChange={(picked) => set({ facilities: picked })}
      />
    </>
  );

  if (fold && folded)
    return (
      <section className="filters folded" aria-label="Filters" ref={box}>
        <button
          type="button"
          className="filters-fold"
          aria-expanded={false}
          onClick={() => setFolded(false)}
        >
          <span className="fold-lead">Filters</span>
          <span className="fold-summary">{fold.summary}</span>
          <span className="fold-change">Change</span>
        </button>
      </section>
    );

  return (
    <section className="filters" aria-label="Filters" ref={box}>
      <FacilityTypeFilter types={filters.types} onChange={(types) => set({ types })} />
      <div className="filter-row">
        <PillChoice
          any="Any"
          legend="Sex"
          options={OPTIONS.sex}
          value={filters.sex}
          onChange={(sex) => set({ sex })}
        />
        {!phone && <div className="filter-group">{pickers}</div>}
        {place}
        <div className="filter-group">
          <Switch checked={filters.openNow} onChange={(openNow) => set({ openNow })}>
            Open now
          </Switch>
          <button
            type="button"
            className="link more-link"
            aria-expanded={showMore}
            aria-controls="more-filters"
            onClick={() => onShowMore(!showMore)}
          >
            {showMore ? 'Fewer filters' : 'More filters'}
            {moreOn > 0 && ` (${moreOn} on)`}
          </button>
        </div>
      </div>
      {showMore && (
        <MoreFilters filters={filters} onChange={set}>
          {phone && <div className="filter-group">{pickers}</div>}
        </MoreFilters>
      )}
      {fold && (
        <button type="button" className="control show-results" onClick={() => setFolded(true)}>
          {fold.found ? `Show ${plural(fold.found, 'facility', 'facilities')}` : 'Show results'}
        </button>
      )}
    </section>
  );
}
