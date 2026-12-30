import { type Sort, SORTS } from '../../lib/filters';
import { Field } from '../../ui/Field';

const LABEL: Record<Sort, string> = {
  status: 'Open first',
  fair: 'Fair order',
  distance: 'Closest',
  open: 'Most open beds',
  recent: 'Most recently updated',
};

export function SortSelect({
  sort,
  hasPlace,
  onChange,
}: {
  sort: Sort;
  hasPlace: boolean;
  onChange: (sort: Sort) => void;
}) {
  return (
    <Field inline label="Sort">
      <select value={sort} onChange={(e) => onChange(e.target.value as Sort)}>
        {SORTS.map((option) => {
          // Sorting by distance needs somewhere to measure from.
          const needsPlace = option === 'distance' && !hasPlace;
          return (
            <option key={option} value={option} disabled={needsPlace}>
              {LABEL[option]}
              {needsPlace && ' (set a location)'}
            </option>
          );
        })}
      </select>
    </Field>
  );
}
