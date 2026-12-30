import { DISTANCES, type Place } from '../../lib/place';
import { Field } from '../../ui/Field';

interface Props {
  place: Place;
  within: number | null;
  onWithin: (miles: number | null) => void;
  onClear: () => void;
}

/** Shown once a location is set: "Within 10 miles of 15222", and a way to clear it. */
export function DistanceLimit({ place, within, onWithin, onClear }: Props) {
  return (
    <div className="distance-limit">
      <Field inline label="Within">
        <select value={within ?? ''} onChange={(e) => onWithin(Number(e.target.value) || null)}>
          {DISTANCES.map((miles) => (
            <option key={miles} value={miles}>
              {miles} miles
            </option>
          ))}
          <option value="">Any distance</option>
        </select>
      </Field>
      <span>
        of <b>{place.label}</b>
      </span>
      <button type="button" className="link" onClick={onClear}>
        Clear location
      </button>
    </div>
  );
}
