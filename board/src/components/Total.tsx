import { LEVEL } from '../data/levels';
import type { Sex } from '../data/types';
import { openBySex, type Who } from '../lib/counts';
import { units } from '../lib/format';
import type { Result } from '../lib/search';
import { StatusPill } from './StatusPill';

/** The facility's headline: known counts only, never a zero for something nobody reported. */
export function Total({ result, sex }: { result: Result; sex: Sex | null }) {
  const { rows, intakes, status, openWithoutCount } = result;
  const beds = new Map<Who, number>();
  for (const { program, availability, state } of rows) {
    if (LEVEL[program.level].unit !== 'bed') continue;
    for (const [who, n] of openBySex(program, availability, state.open, sex)) if (n || availability?.breakdown.length) beds.set(who, (beds.get(who) ?? 0) + n);
  }
  const figures: [string, number][] = (['m', 'f', 'any', 'unsaid'] as const).flatMap((who): [string, number][] => {
    const n = beds.get(who);
    if (n == null) return [];
    const bed = units(n, 'bed');
    return [[who === 'm' ? `male ${bed}` : who === 'f' ? `female ${bed}` : who === 'any' ? bed : `${bed}, sex not given`, n]];
  });
  if (intakes) figures.push([units(intakes, 'intake'), intakes]);
  const words = { open: 'Has openings, no count given', unknown: 'No recent update, call to check', full: 'No open spaces' };
  if (status !== 'open' || !figures.length) return <div className={`total ${status}`}><StatusPill status={status} /><p>{words[status]}</p></div>;
  return (
    <div className="total">
      {figures.map(([label, n]) => <p key={label} className={n ? 'num' : 'num zero'}><b>{n}</b> {label}</p>)}
      {openWithoutCount && <small>+ others open, no count given</small>}
    </div>
  );
}
