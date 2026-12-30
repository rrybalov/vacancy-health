import { useState } from 'react';
import type { Facility } from '../../data/types';
import { type Filters, moreCount, OPTIONS } from '../../lib/filters';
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
}

/**
 * The white box of filters at the top of the board.
 * Row 1: facility type. Row 2: sex, level of care, facilities, open now. Behind a link: everything else.
 */
export function FilterBar({ filters, facilities, fits, onChange }: Props) {
  const moreOn = moreCount(filters);
  const [showMore, setShowMore] = useState(moreOn > 0);
  const set = (change: Partial<Filters>) => onChange({ ...filters, ...change });

  return (
    <section className="filters" aria-label="Filters">
      <FacilityTypeFilter types={filters.types} onChange={(types) => set({ types })} />
      <div className="filter-row">
        <PillChoice
          any="Any"
          legend="Sex"
          options={OPTIONS.sex}
          value={filters.sex}
          onChange={(sex) => set({ sex })}
        />
        <div className="filter-group">
          <LevelPicker selected={filters.levels} onChange={(levels) => set({ levels })} />
          <FacilityPicker
            facilities={facilities}
            fits={fits}
            selected={filters.facilities}
            onChange={(picked) => set({ facilities: picked })}
          />
          <Switch checked={filters.openNow} onChange={(openNow) => set({ openNow })}>
            Open now
          </Switch>
          <button
            type="button"
            className="link more-link"
            aria-expanded={showMore}
            aria-controls="more-filters"
            onClick={() => setShowMore(!showMore)}
          >
            {showMore ? 'Fewer filters' : 'More filters'}
            {moreOn > 0 && ` (${moreOn} on)`}
          </button>
        </div>
      </div>
      {showMore && <MoreFilters filters={filters} onChange={set} />}
    </section>
  );
}
