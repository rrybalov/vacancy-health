import type { Availability, Space } from '../data/types';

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
export function reported(a: Availability | undefined, counts: { space: Space; open: number }[], at: number, by: string): Availability {
  const breakdown = (a?.breakdown ?? []).map((g) => {
    const heard = counts.find((c) => c.space === g.label);
    return heard ? { ...g, open: heard.open } : g;
  });
  const split = breakdown.length > 0 && counts.some((c) => c.space);
  const open = split ? breakdown.reduce((n, g) => n + g.open, 0) : counts.reduce((n, c) => n + c.open, 0);
  return {
    status: open > 0 ? 'open' : 'full', open, breakdown: split ? breakdown : [],
    waitlist: null, nextIntake: null, expected: null, updatedAt: at, source: 'caseworker', by,
  };
}
