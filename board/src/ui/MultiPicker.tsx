import { useId, useState } from 'react';
import { toggled } from '../lib/list';
import { Chevron } from './Chevron';
import { usePopover } from './usePopover';
import './popover.css';
import './MultiPicker.css';

export interface Option<T extends string = string> {
  value: T;
  label: string;
  /** Smaller text after the label, such as a town. */
  hint?: string;
  /** Extra words the type-ahead matches. */
  also?: string;
  /** Doesn't fit the other filters, so it can't be picked. */
  off?: boolean;
}

interface Props<T extends string> {
  label: string;
  options: Option<T>[];
  selected: T[];
  onChange: (next: T[]) => void;
  /** Adds a type-ahead box above the list. The text is its placeholder. */
  search?: string;
}

/** A dropdown that lets someone tick several options. */
export function MultiPicker<T extends string>({
  label,
  options,
  selected,
  onChange,
  search,
}: Props<T>) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const [text, setText] = useState('');
  const id = useId();

  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (o: Option<T>) =>
    words.every((w) => `${o.label} ${o.hint ?? ''} ${o.also ?? ''}`.toLowerCase().includes(w));
  const shown = options.filter(matches);
  const fitting = shown.filter((o) => !o.off);
  const rest = shown.filter((o) => o.off);

  const row = (o: Option<T>) => {
    const checked = selected.includes(o.value);
    return (
      <label key={o.value} className={o.off ? 'off' : undefined}>
        {/* One that was picked before the filters changed can still be unpicked. */}
        <input
          type="checkbox"
          checked={checked}
          disabled={o.off && !checked}
          onChange={() => onChange(toggled(selected, o.value))}
        />
        <span>
          {o.label} {o.hint && <small>{o.hint}</small>}
        </span>
      </label>
    );
  };

  return (
    <div className="picker" ref={ref}>
      <button
        type="button"
        className={`control${selected.length ? ' on' : ''}`}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {label}
        {selected.length > 0 && <span className="badge">{selected.length}</span>}
        <Chevron />
      </button>
      {open && (
        <div className="panel" id={id} role="group" aria-label={label}>
          {search && (
            <input
              type="search"
              autoFocus
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={search}
              aria-label={search}
            />
          )}
          {rest.length > 0 && (
            <p className="fit">
              {fitting.length} fit your filters, {rest.length} grayed out below
            </p>
          )}
          <div className="options">
            {fitting.map(row)}
            {rest.length > 0 && <p className="off-head">Don’t fit your filters</p>}
            {rest.map(row)}
            {!shown.length && <p>Nothing matches “{text}”.</p>}
          </div>
          {selected.length > 0 && (
            <button type="button" className="link" onClick={() => onChange([])}>
              Clear {label.toLowerCase()}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
