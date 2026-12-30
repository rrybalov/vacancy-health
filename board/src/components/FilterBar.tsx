import { useState, type ReactNode } from 'react';
import { BED_TYPES, LEVELS } from '../data/levels';
import type { Facility } from '../data/types';
import { type Filters, moreCount, OPTIONS } from '../lib/filters';
import { MultiPicker } from './MultiPicker';

interface Props { filters: Filters; facilities: Facility[]; onChange: (next: Filters) => void }

function Choice<T extends string>({ className = '', legend, options, value, onChange, any = 'Any' }: {
  legend: string; options: [T, string][]; value: T | null; onChange: (v: T | null) => void; any?: string; className?: string;
}) {
  return (
    <fieldset className={`choice ${className}`}>
      <legend>{legend}</legend>
      <div>
        {([[null, any], ...options] as [T | null, string][]).map(([v, label]) => (
          <button type="button" key={label} aria-pressed={value === v} onClick={() => onChange(v)}>{label}</button>
        ))}
      </div>
    </fieldset>
  );
}

function Pick<T extends string>({ label, options, value, onChange }: { label: string; options: [T, string][]; value: T | null; onChange: (v: T | null) => void }) {
  return (
    <label className="pick">{label}
      <select value={value ?? ''} onChange={(e) => onChange((e.target.value || null) as T | null)}>
        <option value="">Any</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}

function Checks({ legend, children }: { legend: string; children: ReactNode }) {
  return <fieldset className="checks"><legend>{legend}</legend>{children}</fieldset>;
}

export function FilterBar({ filters: q, facilities, onChange }: Props) {
  const [more, setMore] = useState(moreCount(q) > 0);
  const set = (change: Partial<Filters>) => onChange({ ...q, ...change });
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const count = moreCount(q);

  return (
    <section className="filters" aria-label="Filters">
      <Choice className="types" legend="Bed type" any="Any type" options={BED_TYPES.map((t) => [t.value, t.label])} value={q.type} onChange={(type) => set({ type })} />
      <div className="filter-row">
        <Choice legend="Sex" options={OPTIONS.sex} value={q.sex} onChange={(sex) => set({ sex })} />
        <div className="group">
          <MultiPicker
            label="Level of care" selected={q.levels} onChange={(v) => set({ levels: v as Filters['levels'] })}
            options={LEVELS.map((l) => ({ value: l.code, label: l.name, hint: l.asam ?? undefined }))}
          />
          <MultiPicker
            label="Facilities" search="Find a facility" selected={q.facilities} onChange={(v) => set({ facilities: v })}
            options={facilities.map((f) => ({ value: f.id, label: f.name, hint: f.city ?? undefined, also: f.org })).sort((a, b) => a.label.localeCompare(b.label))}
          />
          <label className="switch"><input type="checkbox" role="switch" checked={q.openNow} onChange={(e) => set({ openNow: e.target.checked })} />Open now</label>
          <button type="button" className={`control${count ? ' on' : ''}`} aria-expanded={more} aria-controls="more-filters" onClick={() => setMore(!more)}>
            {more ? 'Fewer filters' : 'More filters'}{count > 0 && <span className="badge">{count}</span>}
          </button>
        </div>
      </div>
      {more && (
        <div className="more" id="more-filters">
          <div className="picks">
            <Pick label="Age" options={OPTIONS.age} value={q.age} onChange={(age) => set({ age })} />
          <Pick label="Insurance or payment" options={OPTIONS.payer} value={q.payer} onChange={(payer) => set({ payer })} />
          <Pick label="MOUD needed" options={OPTIONS.moud} value={q.moud} onChange={(moud) => set({ moud })} />
          <Pick label="Language" options={OPTIONS.language} value={q.language} onChange={(language) => set({ language })} />
          <label className="pick">Out-of-county sites
            <select value={q.outside} onChange={(e) => set({ outside: e.target.value as Filters['outside'] })}>{OPTIONS.outside.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
          </label>
          </div>
          <Checks legend="Population">
            {OPTIONS.pops.map(([v, label]) => <label key={v}><input type="checkbox" checked={q.pops.includes(v)} onChange={() => set({ pops: toggle(q.pops, v) })} />{label}</label>)}
          </Checks>
          <Checks legend="Justice involvement">
            {OPTIONS.justice.map(([v, label]) => <label key={v}><input type="checkbox" checked={q.justice.includes(v)} onChange={() => set({ justice: toggle(q.justice, v) })} />{label}</label>)}
          </Checks>
          <Checks legend="Travel">
            <label><input type="checkbox" checked={q.transport} onChange={(e) => set({ transport: e.target.checked })} />Program offers transport</label>
          </Checks>
        </div>
      )}
    </section>
  );
}
