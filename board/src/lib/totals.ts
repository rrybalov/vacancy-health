import { LEVEL } from '../data/levels';
import type { Sex } from '../data/types';
import { openBySex, type Who } from './counts';
import { units } from './format';
import type { Result } from './search';

export interface Figure {
  label: string;
  count: number;
}

const ORDER: Who[] = ['m', 'f', 'any', 'unsaid'];

function bedLabel(who: Who, count: number): string {
  const bed = units(count, 'bed');
  if (who === 'm') return `male ${bed}`;
  if (who === 'f') return `female ${bed}`;
  return who === 'any' ? bed : `${bed}, sex not given`;
}

/** A facility's headline numbers: open beds by sex, then intake slots. Known counts only, never a zero for something nobody reported. */
export function headlineFigures({ rows, intakes }: Result, sex: Sex | null): Figure[] {
  const beds = new Map<Who, number>();
  for (const { program, availability, state } of rows) {
    if (LEVEL[program.level].unit !== 'bed') continue;
    for (const [who, n] of openBySex(program, availability, state.open, sex)) {
      if (n || availability?.breakdown.length) beds.set(who, (beds.get(who) ?? 0) + n);
    }
  }
  const figures = ORDER.flatMap((who): Figure[] => {
    const count = beds.get(who);
    return count == null ? [] : [{ label: bedLabel(who, count), count }];
  });
  if (intakes) figures.push({ label: units(intakes, 'intake'), count: intakes });
  return figures;
}
