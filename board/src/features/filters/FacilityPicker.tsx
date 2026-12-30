import type { Facility } from '../../data/types';
import { MultiPicker } from '../../ui/MultiPicker';

interface Props {
  facilities: Facility[];
  /** Facilities that fit the other filters. The rest are grayed out. */
  fits: Set<string>;
  selected: string[];
  onChange: (ids: string[]) => void;
}

/** Narrow the board to named facilities, with a type-ahead that also matches the provider's name. */
export function FacilityPicker({ facilities, fits, selected, onChange }: Props) {
  const options = facilities
    .map((f) => ({
      value: f.id,
      label: f.name,
      hint: f.city ?? undefined,
      also: f.org,
      off: !fits.has(f.id),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return (
    <MultiPicker
      label="Facilities"
      search="Find a facility"
      options={options}
      selected={selected}
      onChange={onChange}
    />
  );
}
