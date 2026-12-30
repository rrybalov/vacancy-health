import { useState, type ReactNode } from 'react';
import { BED_TYPES, LEVELS } from '../data/levels';
import type { Facility } from '../data/types';
import { type Filters, moreCount, OPTIONS } from '../lib/filters';
import { MultiPicker } from './MultiPicker';

interface Props { filters: Filters; facilities: Facility[]; /** Facilities that fit everything else picked. */ fits: Set<string>; onChange: (next: Filters) => void }

interface ChoiceProps<T extends string> { legend: string; options: [T, string][]; value: T | null; onChange: (v: T | null) => void; /** Label for "no filter". Leave it out when one option is always on. */ any?: string }

function Choice<T extends string>({ legend, options, value, onChange, any }: ChoiceProps<T>) {
  const all: [T | null, string][] = any ? [[null, any], ...options] : options;
  return (
    <fieldset className="choice">
      <legend>{legend}</legend>
      <div>{all.map(([v, label]) => <button type="button" key={label} aria-pressed={value === v} onClick={() => onChange(v)}>{label}</button>)}</div>
    </fieldset>
  );
}

function Checks({ legend, children }: { legend: string; children: ReactNode }) {
  return <fieldset className="checks"><legend>{legend}</legend>{children}</fieldset>;
}

export function FilterBar({ filters: q, facilities, fits, onChange }: Props) {
  const [more, setMore] = useState(moreCount(q) > 0);
  const set = (change: Partial<Filters>) => onChange({ ...q, ...change });
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const count = moreCount(q);

  return (
    <section className="filters" aria-label="Filters">
      <fieldset className="choice types">
        <legend>Facility type <span>pick any that fit</span></legend>
        <div>
          <button type="button" aria-pressed={!q.types.length} onClick={() => set({ types: [] })}>Any type</button>
          {BED_TYPES.map((t) => <button type="button" key={t.value} aria-pressed={q.types.includes(t.value)} onClick={() => set({ types: toggle(q.types, t.value) })}>{t.label}</button>)}
        </div>
      </fieldset>
      <div className="filter-row">
        <Choice any="Any" legend="Sex" options={OPTIONS.sex} value={q.sex} onChange={(sex) => set({ sex })} />
        <div className="group">
          <MultiPicker
            label="Level of care" selected={q.levels} onChange={(v) => set({ levels: v as Filters['levels'] })}
            options={LEVELS.map((l) => ({ value: l.code, label: l.name, hint: l.asam ?? undefined }))}
          />
          <MultiPicker
            label="Facilities" search="Find a facility" selected={q.facilities} onChange={(v) => set({ facilities: v })}
            options={facilities.map((f) => ({ value: f.id, label: f.name, hint: f.city ?? undefined, also: f.org, off: !fits.has(f.id) })).sort((a, b) => a.label.localeCompare(b.label))}
          />
          <label className="switch"><input type="checkbox" role="switch" checked={q.openNow} onChange={(e) => set({ openNow: e.target.checked })} />Open now</label>
          <button type="button" className="link more-link" aria-expanded={more} aria-controls="more-filters" onClick={() => setMore(!more)}>
            {more ? 'Fewer filters' : 'More filters'}{count > 0 && ` (${count} on)`}
          </button>
        </div>
      </div>
      {more && (
        <div className="more" id="more-filters">
          <Choice any="Any" legend="Age" options={OPTIONS.age} value={q.age} onChange={(age) => set({ age })} />
          <Choice any="Any" legend="Insurance or payment" options={OPTIONS.payer} value={q.payer} onChange={(payer) => set({ payer })} />
          <Choice any="Any" legend="MOUD needed" options={OPTIONS.moud} value={q.moud} onChange={(moud) => set({ moud })} />
          <Choice any="Any" legend="Language" options={OPTIONS.language} value={q.language} onChange={(language) => set({ language })} />
          <Choice legend="Out-of-county sites" options={OPTIONS.outside} value={q.outside} onChange={(outside) => set({ outside: outside ?? 'beds' })} />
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
