import { LEVEL } from '../data/levels';
import type { Availability, Program, Sex, Space, SpaceGroup } from '../data/types';

export type Who = Sex | 'any' | 'unsaid';
export const WHO: Record<Who, string> = {
  m: 'Male',
  f: 'Female',
  any: 'Male or female',
  unsaid: 'Sex not given',
};

/** A bed program that takes both has to count male and female beds apart. Outpatient slots go to anyone. */
const splits = (p: Program) => LEVEL[p.level].unit === 'bed' && p.sex?.length === 2;

/** The spaces a count is asked for: what the program last split it by, or male and female where beds are separate. */
export const spacesOf = (p: Program, a: Availability | undefined): Space[] =>
  a?.breakdown.length ? a.breakdown.map((g) => g.label) : splits(p) ? [WHO.m, WHO.f] : [null];

/** Open spaces by who can take them. Empty when there is no number. A total nobody split is never guessed at. */
export function openBySex(
  p: Program,
  a: Availability | undefined,
  open: number | null,
  sex: Sex | null,
): [Who, number][] {
  if (!a || open == null) return [];
  if (a.breakdown.length)
    return a.breakdown
      .filter((g) => !sex || !g.sex || g.sex === sex)
      .map((g) => [g.sex ?? 'any', g.open]);
  if (p.sex?.length === 1) return [[p.sex[0]!, open]];
  return [[p.sex && !splits(p) ? 'any' : 'unsaid', open]];
}

/** Known open spaces a referral could take. 0 when the program gave no number. */
export const spacesLeft = (a: Availability, space: Space): number =>
  a.status === 'full' ? 0 : (a.breakdown.find((g) => g.label === space)?.open ?? a.open ?? 0);

/** Adds or takes spaces without touching the update time: a referral is not news from the program. */
export const shift = (a: Availability, space: Space, by: number): Availability => ({
  ...a,
  open: (a.open ?? 0) + by,
  breakdown: a.breakdown.map((g) => (g.label === space ? { ...g, open: g.open + by } : g)),
});

/** A count a caseworker heard by phone. Spaces they didn't ask about keep their last number. */
export function reported(
  a: Availability | undefined,
  counts: { space: Space; open: number }[],
  at: number,
  by: string,
): Availability {
  const old: SpaceGroup[] = a?.breakdown.length
    ? a.breakdown
    : counts.flatMap((c) =>
        c.space
          ? [
              {
                label: c.space,
                sex: c.space === WHO.m ? 'm' : c.space === WHO.f ? 'f' : null,
                open: c.open,
              },
            ]
          : [],
      );
  const breakdown = old.map((g) => {
    const heard = counts.find((c) => c.space === g.label);
    return heard ? { ...g, open: heard.open } : g;
  });
  const split = breakdown.length > 0 && counts.some((c) => c.space);
  const open = split
    ? breakdown.reduce((n, g) => n + g.open, 0)
    : counts.reduce((n, c) => n + c.open, 0);
  return {
    status: open > 0 ? 'open' : 'full',
    open,
    breakdown: split ? breakdown : [],
    waitlist: null,
    nextIntake: null,
    expected: null,
    updatedAt: at,
    source: 'caseworker',
    by,
  };
}
