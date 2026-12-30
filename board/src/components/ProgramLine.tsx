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
      {state.freshness === 'aging' && 'Aging, '}
      {state.freshness === 'expired' && 'Last heard '}
      {ago(a.updatedAt, now)}, {SOURCE_LABEL[a.source]}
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
      <span className="p-name">{level.name}{level.asam && <span className="code">{level.asam}</span>}</span>
      <span className="p-count">
        {state.open
          ? <><b className="num">{state.open}</b> {units(state.open, level.unit)}{program.capacity ? ` of ${program.capacity}` : ''}</>
          : <StatusPill status={state.status} />}
      </span>
      <span className="p-extra">
        {a && state.freshness === 'expired' ? `was ${countPhrase(a, level.unit).toLowerCase()}` : extra.join(' · ')}
      </span>
      <Freshness row={row} now={now} />
    </li>
  );
}
