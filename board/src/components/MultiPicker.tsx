import { useId, useState } from 'react';
import { usePopover } from './usePopover';

export interface Option { value: string; label: string; hint?: string; /** Extra words the type-ahead matches. */ also?: string }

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
  const toggle = (v: string) => onChange(selected.includes(v) ? selected.filter((x) => x !== v) : [...selected, v]);

  return (
    <div className="picker" ref={ref}>
      <button type="button" className={`control${selected.length ? ' on' : ''}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
        {label}{selected.length > 0 && <span className="badge">{selected.length}</span>}
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && (
        <div className="panel" id={id} role="group" aria-label={label}>
          {search && <input type="search" autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder={search} aria-label={search} />}
          <div className="options">
            {shown.map((o) => (
              <label key={o.value}>
                <input type="checkbox" checked={selected.includes(o.value)} onChange={() => toggle(o.value)} />
                <span>{o.label}{o.hint && <small>{o.hint}</small>}</span>
              </label>
            ))}
            {!shown.length && <p>Nothing matches “{text}”.</p>}
          </div>
          {selected.length > 0 && <button type="button" className="link" onClick={() => onChange([])}>Clear {label.toLowerCase()}</button>}
        </div>
      )}
    </div>
  );
}
