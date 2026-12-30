import { FAIR_ORDER, type Sort } from '../../lib/filters';
import { Info } from '../../ui/Info';
import { SortSelect } from './SortSelect';
import { type View, ViewToggle } from './ViewToggle';
import './SortBar.css';

interface Props {
  sort: Sort;
  /** Sorting by distance needs a location to measure from. */
  hasPlace: boolean;
  onSort: (sort: Sort) => void;
  view: View;
  onView: (view: View) => void;
}

/** How the results are shown: their order, and list or map. It sits at the right of the results row. */
export function SortBar({ sort, hasPlace, onSort, view, onView }: Props) {
  return (
    <div className="sort-and-view">
      <SortSelect sort={sort} hasPlace={hasPlace} onChange={onSort} />
      <Info label="How results are ordered">
        Open first shows open programs, then unknown or aging, then full. Inside each group the most
        recently updated comes first.
        {FAIR_ORDER &&
          ' Fair order keeps the three groups and shuffles each one for every search, so large and small providers get the same chance to be seen.'}{' '}
        Cards stay where they are when a count changes, and Update list sorts them again. Miles are
        straight-line. A typed address stays in this browser.
      </Info>
      <ViewToggle view={view} onChange={onView} />
    </div>
  );
}
