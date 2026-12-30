import { LEVELS } from '../../data/levels';
import type { Facility } from '../../data/types';
import { SOURCE_LABEL } from '../../lib/format';
import { Field } from '../../ui/Field';
import type { ActivityFilterKey, ActivityFilters } from './activityFilters';

interface Props {
  filters: ActivityFilters;
  facilities: Facility[];
  /** Everyone who appears in the log. */
  users: string[];
  onChange: (key: ActivityFilterKey, value: string) => void;
  /** Leave out when there is nothing to clear. */
  onClear?: () => void;
}

/** The filters above the activity log: facility, program, user, source and a date range. */
export function ActivityFilterBar({ filters, facilities, users, onChange, onClear }: Props) {
  const byName = [...facilities].sort((a, b) => a.name.localeCompare(b.name));

  /** A dropdown that starts on "Any". Each option is [value, what it says]. */
  const choice = (key: ActivityFilterKey, label: string, options: [string, string][]) => (
    <Field label={label}>
      <select value={filters[key]} onChange={(e) => onChange(key, e.target.value)}>
        <option value="">Any</option>
        {options.map(([value, text]) => (
          <option key={value} value={value}>
            {text}
          </option>
        ))}
      </select>
    </Field>
  );
  const date = (key: 'from' | 'to', label: string) => (
    <Field label={label}>
      <input type="date" value={filters[key]} onChange={(e) => onChange(key, e.target.value)} />
    </Field>
  );

  return (
    <div className="filters">
      <div className="fields">
        {choice(
          'facility',
          'Facility',
          byName.map((f) => [f.id, f.name]),
        )}
        {choice(
          'level',
          'Program',
          LEVELS.map((level) => [level.code, level.name]),
        )}
        {choice(
          'by',
          'User',
          users.map((user) => [user, user]),
        )}
        {choice('source', 'Source', Object.entries(SOURCE_LABEL))}
        {date('from', 'From')}
        {date('to', 'To')}
        {onClear && (
          <button type="button" className="link" onClick={onClear}>
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
