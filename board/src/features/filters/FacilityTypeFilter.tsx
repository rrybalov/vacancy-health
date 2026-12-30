import { BED_TYPES, type BedType } from '../../data/levels';
import { toggled } from '../../lib/list';
import { Pill, PillGroup } from '../../ui/PillChoice';

const LEGEND = (
  <>
    Facility type <span>pick any that fit</span>
  </>
);

/** A client can qualify for more than one type, such as residential and shelter, so any number can be on. */
export function FacilityTypeFilter({
  types,
  onChange,
}: {
  types: BedType[];
  onChange: (types: BedType[]) => void;
}) {
  return (
    <PillGroup legend={LEGEND} className="facility-types">
      <Pill pressed={!types.length} onClick={() => onChange([])}>
        Any type
      </Pill>
      {BED_TYPES.map((type) => (
        <Pill
          key={type.value}
          pressed={types.includes(type.value)}
          onClick={() => onChange(toggled(types, type.value))}
        >
          {type.label}
        </Pill>
      ))}
    </PillGroup>
  );
}
