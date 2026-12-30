import { useEffect, useRef } from 'react';
import type { Chip, Filters } from '../../lib/filters';
import './FilterChips.css';

interface Props {
  /** The filters that are on but out of sight (outOfSight in lib/filters.ts). Each gets a chip that removes it. */
  hidden: Chip[];
  /** How many filters are on in all, in sight or not. */
  on: number;
  onChange: (next: Filters) => void;
  onClearAll: () => void;
}

/**
 * One removable chip per filter that is on but out of sight (inside a dropdown or behind More filters),
 * plus a way to clear every filter for the next client.
 */
export function FilterChips({ hidden, on, onChange, onClearAll }: Props) {
  // Removing a chip takes away the button that had the keyboard. It moves to the chip that slid into
  // its place, then to "Clear all", or to the result count once no filter is left.
  const list = useRef<HTMLUListElement>(null);
  const removedAt = useRef<number | null>(null);
  useEffect(() => {
    if (removedAt.current == null) return;
    const left = list.current?.querySelectorAll('button');
    const next = left?.[Math.min(removedAt.current, left.length - 1)];
    (next ?? document.querySelector<HTMLElement>('.results-total'))?.focus();
    removedAt.current = null;
  }, [on]);
  const remove = (index: number, next: Filters) => {
    removedAt.current = index;
    onChange(next);
  };
  const clearAll = () => {
    removedAt.current = 0;
    onClearAll();
  };

  if (!on) return null;
  return (
    <ul className="chips" aria-label="Active filters" ref={list}>
      {hidden.map((chip, index) => (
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
        <button type="button" className="link" onClick={clearAll}>
          Clear all, new client
        </button>
      </li>
    </ul>
  );
}
