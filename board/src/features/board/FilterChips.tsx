import type { Facility } from '../../data/types';
import { chips, type Filters, NO_FILTERS } from '../../lib/filters';
import './FilterChips.css';

interface Props {
  filters: Filters;
  facilities: Facility[];
  onChange: (next: Filters) => void;
}

/** One removable chip per filter that is on, plus a way to clear them all for the next client. */
export function FilterChips({ filters, facilities, onChange }: Props) {
  const active = chips(filters, (id) => facilities.find((f) => f.id === id)?.name ?? id);
  if (!active.length) return null;
  return (
    <ul className="chips" aria-label="Active filters">
      {active.map((chip) => (
        <li key={chip.key}>
          <button
            type="button"
            onClick={() => onChange(chip.without)}
            aria-label={`Remove ${chip.label}`}
          >
            {chip.label}
            <span aria-hidden="true">×</span>
          </button>
        </li>
      ))}
      <li>
        <button type="button" className="link" onClick={() => onChange(NO_FILTERS)}>
          Clear all, new client
        </button>
      </li>
    </ul>
  );
}
