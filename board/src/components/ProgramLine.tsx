import { LEVEL } from '../data/levels';
import type { Sex } from '../data/types';
import { ago, countPhrase, day, exactTime, plural, SOURCE_LABEL, units } from '../lib/format';
import type { Row } from '../lib/search';
import { StatusPill } from './StatusPill';

export function Freshness({ row, now }: { row: Row; now: number }) {
  const { availability: a, state } = row;
  if (!a) return <span className="fresh never">No recent update</span>;
  return (
    <span className={`fresh ${state.freshness}`} title={exactTime(a.updatedAt)}>
      {state.freshness === 'aging' && 'Aging, updated '}
      {state.freshness === 'expired' && 'No recent update, last heard '}
      {state.freshness === 'fresh' && 'Updated '}
      {ago(a.updatedAt, now)} {SOURCE_LABEL[a.source]}
    </span>
  );
}

/** One program inside a facility: level, what's open, and how fresh that is. */
export function ProgramLine({ row, now, sex }: { row: Row; now: number; sex: Sex | null }) {
  const { program, availability: a, state } = row;
  const level = LEVEL[program.level];
  const groups = a?.breakdown.filter((g) => !sex || g.sex === null || g.sex === sex) ?? [];
  const extra: string[] = [];
  if (a && state.freshness !== 'expired') {
    if (groups.length && state.status === 'open') extra.push(groups.map((g) => `${g.open} ${g.label.toLowerCase()}`).join(', '));
    if (a.nextIntake) extra.push(`next intake ${day(a.nextIntake, now)}`);
    if (a.waitlist) extra.push(`${a.waitlist} waiting`);
    if (a.expected) extra.push(`${plural(a.expected.count, level.unit === 'bed' ? 'bed' : 'slot')} opening ${day(a.expected.on, now)}`);
  }
  return (
    <li className="line">
      <div className="line-name">
        <b>{level.name}</b>{level.asam && <span className="code">{level.asam}</span>}
        {extra.length > 0 && <span className="extra">{extra.join(' · ')}</span>}
      </div>
      <div className="line-count">
        {state.open ? <b className="num">{state.open}<small> {units(state.open, level.unit)}{program.capacity ? ` of ${program.capacity}` : ''}</small></b> : <StatusPill status={state.status} />}
        {a && state.freshness === 'expired' && <small className="was">was {countPhrase(a, level.unit).toLowerCase()}</small>}
      </div>
      <Freshness row={row} now={now} />
    </li>
  );
}
