import { useId, useState } from 'react';
import { LEVEL } from '../data/levels';
import type { Facility, Sex } from '../data/types';
import { openBySex, WHO } from '../lib/counts';
import { ago, clock, countPhrase, day, exactTime, plural, SOURCE_LABEL } from '../lib/format';
import { admissionRules } from '../lib/rules';
import type { Row } from '../lib/search';
import { StatusPill } from './StatusPill';

export function Freshness({ row, now }: { row: Row; now: number }) {
  const [exact, setExact] = useState(false);
  const { availability: a, state } = row;
  if (!a) return <span className="fresh never">No recent update</span>;
  const when = exact ? exactTime(a.updatedAt) : ago(a.updatedAt, now);
  const lead = state.freshness === 'aging' ? 'Aging, ' : state.freshness === 'expired' ? 'Last heard ' : '';
  return (
    <button type="button" className={`fresh ${state.freshness}`} title={exactTime(a.updatedAt)} aria-label={`Updated ${exactTime(a.updatedAt)}, ${SOURCE_LABEL[a.source]}`} onClick={() => setExact(!exact)}>
      {a.source === 'caseworker'
        ? <>{lead}{state.freshness === 'expired' ? when : <>{lead ? 'reported' : 'Reported'} by a {a.by.replace(/^C/, 'c')}, {exact || now - a.updatedAt > 43_200_000 ? when : clock(a.updatedAt)}</>}</>
        : <>{lead || 'Updated '}{when} · {SOURCE_LABEL[a.source]}</>}
    </button>
  );
}

function Rules({ facility, row, id }: { facility: Facility; row: Row; id: string }) {
  return (
    <dl className="rules" id={id}>
      {admissionRules(facility, row.program).map((r) => (
        <div key={r.label}><dt>{r.label}</dt><dd className={r.value ? '' : 'unknown'}>{r.value ?? 'Unknown, ask the program'}{r.confirmed && <small>{r.confirmed}</small>}</dd></div>
      ))}
    </dl>
  );
}

interface Props { facility: Facility; row: Row; now: number; sex: Sex | null; referred: number; startOpen?: boolean }

/** One program inside a facility: level, what's open, how fresh that is, and its admission rules behind the name. */
export function ProgramLine({ facility, row, now, sex, referred, startOpen = false }: Props) {
  const [open, setOpen] = useState(startOpen);
  const id = useId();
  const { program, availability: a, state } = row;
  const level = LEVEL[program.level];
  const extra: string[] = [];
  if (a && state.freshness !== 'expired') {
    if (a.nextIntake) extra.push(`next intake ${day(a.nextIntake, now)}`);
    if (a.waitlist) extra.push(`${a.waitlist} waiting`);
    if (a.expected) extra.push(`${plural(a.expected.count, level.unit === 'bed' ? 'bed' : 'slot')} opening ${day(a.expected.on, now)}`);
  } else if (a) extra.push(`was ${countPhrase(a, level.unit).toLowerCase()}`);
  if (referred) extra.push(`${referred} referred`);
  return (
    <li className={state.status}>
      <div className="line">
        <span className="p-name">
          <button type="button" aria-expanded={open} aria-controls={id} title="Admission rules" onClick={() => setOpen(!open)}>
            <b>{level.name}</b>{level.asam && <span className="code">{level.asam}</span>}
            <svg width="9" height="9" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          {extra.length > 0 && <span className={`extra${state.freshness === 'expired' ? ' old' : ''}`}>{extra.join(' · ')}</span>}
        </span>
        <Freshness row={row} now={now} />
        <span className="p-count">
          {state.status === 'open' && state.open != null
            ? openBySex(program, a, state.open, sex).map(([who, n]) => <span key={who} className={`by ${n ? 'some' : 'none'} ${who}`}>{WHO[who]} <b className="num">{n || 'Full'}</b></span>)
            : <StatusPill status={state.status} />}
        </span>
      </div>
      {open && <Rules facility={facility} row={row} id={id} />}
    </li>
  );
}
