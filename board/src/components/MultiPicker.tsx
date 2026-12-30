import { useId, useState } from 'react';
import { usePopover } from './usePopover';

export interface Option { value: string; label: string; hint?: string; /** Extra words the type-ahead matches. */ also?: string; /** Doesn't fit the other filters, so it can't be picked. */ off?: boolean }

interface Props {
  label: string;
  options: Option[];
  selected: string[];
  onChange: (next: string[]) => void;
  /** Adds a type-ahead box above the list. */
  search?: string;
}

export function MultiPicker({ label, options, selected, onChange, search }: Props) {
  const { open, setOpen, ref } = usePopover<HTMLDivElement>();
  const [text, setText] = useState('');
  const id = useId();
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = options.filter((o) => words.every((w) => `${o.label} ${o.hint ?? ''} ${o.also ?? ''}`.toLowerCase().includes(w)));
  const fitting = shown.filter((o) => !o.off);
  const rest = shown.filter((o) => o.off);
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);

  // One that was picked before the filters changed can still be unpicked.
  const row = (o: Option) => (
    <label key={o.value} className={o.off ? 'off' : undefined}>
      <input type="checkbox" checked={selected.includes(o.value)} disabled={o.off && !selected.includes(o.value)} onChange={() => toggle(o.value)} />
      <span>{o.label} {o.hint && <small>{o.hint}</small>}</span>
    </label>
  );

  return (
    <div className="picker" ref={ref}>
      <button type="button" className={`control${selected.length ? ' on' : ''}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {label}{selected.length > 0 && <span className="badge">{selected.length}</span>}
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="panel" id={id} role="group" aria-label={label}>
          {search && <input type="search" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={search} aria-label={search} />}
          {rest.length > 0 && <p className="fit">{fitting.length} fit your filters, {rest.length} grayed out below</p>}
          <div className="options">
            {fitting.map(row)}
            {rest.length > 0 && <p className="off-head">Don’t fit your filters</p>}
            {rest.map(row)}
            {!shown.length && <p>Nothing matches “{text}”.</p>}
          </div>
          {selected.length > 0 && <button type="button" className="link" onClick={() => onChange([])}>Clear {label.toLowerCase()}</button>}
        </div>
      )}
    </div>
  );
}
