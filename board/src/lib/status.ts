import { LEVEL } from '../data/levels';
import type { Availability, Program, Sex } from '../data/types';

const HOUR = 3_600_000;
/** A caseworker's phone report goes stale faster than the program's own update. */
const CASEWORKER_WINDOW_HOURS = 4;

export type Freshness = 'fresh' | 'aging' | 'expired' | 'never';
export type Status = 'open' | 'full' | 'unknown';

export interface ProgramState {
  status: Status;
  freshness: Freshness;
  /** Known open spaces for the sex being searched. null when no number was given. */
  open: number | null;
}

export function freshnessOf(p: Program, a: Availability | undefined, now: number): Freshness {
  if (!a) return 'never';
  const own = LEVEL[p.level].windowHours;
  const hours = a.source === 'caseworker' ? Math.min(CASEWORKER_WINDOW_HOURS, own) : own;
  const age = (now - a.updatedAt) / HOUR;
  if (age <= hours) return 'fresh';
  // "Expired" always follows the level's own window, so a phone report isn't thrown away early.
  return age <= own * 2 ? 'aging' : 'expired';
}

export function openFor(a: Availability, sex: Sex | null): number | null {
  if (!sex || !a.breakdown.length) return a.open;
  return a.breakdown.filter((g) => g.sex === null || g.sex === sex).reduce((n, g) => n + g.open, 0);
}

export function stateOf(
  p: Program,
  a: Availability | undefined,
  now: number,
  sex: Sex | null = null,
): ProgramState {
  const freshness = freshnessOf(p, a, now);
  if (!a || freshness === 'expired') return { status: 'unknown', freshness, open: null };
  if (a.status === 'full') return { status: 'full', freshness, open: 0 };
  const open = openFor(a, sex);
  return { status: open === 0 ? 'full' : 'open', freshness, open };
}
