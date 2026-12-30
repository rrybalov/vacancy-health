import { useEffect, useRef } from 'react';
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

  // Removing a chip takes away the button that had the keyboard. It moves to the chip that slid into
  // its place, or to the result count once no chips are left.
  const list = useRef<HTMLUListElement>(null);
  const removedAt = useRef<number | null>(null);
  useEffect(() => {
    if (removedAt.current == null) return;
    const left = list.current?.querySelectorAll('button');
    const next = left?.[Math.min(removedAt.current, left.length - 1)];
    (next ?? document.querySelector<HTMLElement>('.results-total'))?.focus();
    removedAt.current = null;
  }, [active.length]);
  const remove = (index: number, next: Filters) => {
    removedAt.current = index;
    onChange(next);
  };

  if (!active.length) return null;
  return (
    <ul className="chips" aria-label="Active filters" ref={list}>
      {active.map((chip, index) => (
        <li key={chip.key}>
          <button
            type="button"
            onClick={() => remove(index, chip.without)}
            aria-label={`Remove ${chip.label}`}
          >
            {chip.label}
            <span aria-hidden="true">×</span>
          </button>
        </li>
      ))}
      <li>
        <button type="button" className="link" onClick={() => remove(0, NO_FILTERS)}>
          Clear all, new client
        </button>
      </li>
    </ul>
  );
}
