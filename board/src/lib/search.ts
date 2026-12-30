import { LEVEL, levelOrder } from '../data/levels';
import type { Availability, Board, Facility, Program } from '../data/types';
import {
  FAIR_ORDER,
  type Filters,
  matchFacility,
  matchProgram,
  type Match,
  type Sort,
} from './filters';
import { miles, type Point } from './geo';
import { hash } from './random';
import { stateOf, type ProgramState, type Status } from './status';

export interface Row {
  program: Program;
  availability: Availability | undefined;
  state: ProgramState;
  match: Match;
}

export interface Result {
  facility: Facility;
  /** Programs that fit the search, then the rest of the facility's programs. */
  rows: Row[];
  others: Row[];
  status: Status;
  /** Known open spaces across the programs that fit. */
  beds: number;
  intakes: number;
  /** At least one program said "open" with no number. */
  openWithoutCount: boolean;
  fresh: boolean;
  possible: string[];
  updatedAt: number | null;
  distance: number | null;
}

export function summarize(
  facility: Facility,
  rows: Row[],
  others: Row[],
  origin: Point | null,
): Result {
  const sum = (unit: 'bed' | 'intake') =>
    rows
      .filter((r) => LEVEL[r.program.level].unit === unit)
      .reduce((n, r) => n + (r.state.open ?? 0), 0);
  const open = rows.filter((r) => r.state.status === 'open');
  const status: Status = open.length
    ? 'open'
    : rows.some((r) => r.state.status === 'unknown')
      ? 'unknown'
      : 'full';
  const sure = rows.some((r) => r.match.verdict === 'yes');
  const updates = rows.flatMap((r) => (r.availability ? [r.availability.updatedAt] : []));
  return {
    facility,
    rows,
    others,
    status,
    beds: sum('bed'),
    intakes: sum('intake'),
    openWithoutCount: open.some((r) => r.state.open == null),
    fresh:
      status === 'open'
        ? open.some((r) => r.state.freshness === 'fresh')
        : rows.some((r) => r.state.freshness === 'fresh'),
    possible: sure ? [] : [...new Set(rows.flatMap((r) => r.match.unknown))],
    updatedAt: updates.length ? Math.max(...updates) : null,
    distance:
      origin && facility.lat != null && facility.lng != null
        ? miles(origin, { lat: facility.lat, lng: facility.lng })
        : null,
  };
}

export function facilityRows(board: Board, f: Facility, now: number, q: Filters): Row[] {
  return f.programs
    .map((program) => {
      const availability = board.availability[program.id];
      return {
        program,
        availability,
        state: stateOf(program, availability, now, q.sex),
        match: matchProgram(f, program, q),
      };
    })
    .sort((a, b) => levelOrder(a.program.level) - levelOrder(b.program.level));
}

/** Open first, then unknown or stale, then full. Every order but the three a person picks uses these tiers. */
const tier = (r: Result) =>
  r.status === 'open' && r.fresh ? 0 : r.status === 'full' && r.fresh ? 2 : 1;

export function search(
  board: Board,
  q: Filters,
  sort: Sort,
  origin: Point | null,
  seed: string,
  now: number,
  within: number | null = null,
): Result[] {
  const results: Result[] = [];
  for (const f of board.facilities) {
    if (!matchFacility(f, q)) continue;
    const rows = facilityRows(board, f, now, q);
    const isOpenNow = (r: Row) => r.state.status === 'open' && r.state.freshness === 'fresh';
    const fits = rows.filter((r) => r.match.verdict !== 'no' && (!q.openNow || isOpenNow(r)));
    if (!fits.length) continue;
    const result = summarize(
      f,
      fits,
      rows.filter((r) => !fits.includes(r)),
      origin,
    );
    // A site with no listed address stays in, so missing data never hides an option.
    if (within && result.distance != null && result.distance > within) continue;
    results.push(result);
  }
  // The starting order: inside a tier, the most recently updated comes first. Names settle a tie,
  // so the same search always gives the same list.
  const status = (a: Result, b: Result) =>
    tier(a) - tier(b) ||
    (b.updatedAt ?? 0) - (a.updatedAt ?? 0) ||
    a.facility.name.localeCompare(b.facility.name) ||
    a.facility.id.localeCompare(b.facility.id);
  // Fair order: inside a tier, everyone is shuffled per search, never ranked by size, name or popularity.
  const shuffled = (r: Result) => hash(`${seed}:${r.facility.id}`);
  const fair = (a: Result, b: Result) => tier(a) - tier(b) || shuffled(a) - shuffled(b);
  // What settles a tie in the other orders.
  const rest = FAIR_ORDER ? fair : status;
  const by: Record<Sort, (a: Result, b: Result) => number> = {
    status,
    fair,
    distance: (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || rest(a, b),
    open: (a, b) => b.beds + b.intakes - (a.beds + a.intakes) || rest(a, b),
    recent: (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || rest(a, b),
  };
  // Places that confirmed they fit come before possible matches, whatever the order. The order applies
  // inside each of the two groups.
  const confirmedFirst = (a: Result, b: Result) =>
    Number(a.possible.length > 0) - Number(b.possible.length > 0);
  return results.sort((a, b) => confirmedFirst(a, b) || by[sort](a, b) || 0);
}

const isPossible = (r: Result) => r.possible.length > 0;

/**
 * Puts a fresh search back in the order the list had when the search was last asked for, so a card
 * never moves while someone is reading it or logging on it. A count can change at any moment: the card
 * shows the new count where it stands.
 *
 * `held` is the facility ids in the order they were shown. `loose` is the same search with Open now
 * switched off: a held facility that just filled no longer fits Open now, and it is taken from there so
 * its card stays instead of vanishing. A facility that newly fits goes to the end of its group.
 * Confirmed matches still come before possible ones.
 */
export function holdOrder(fresh: Result[], loose: Result[], held: readonly string[]): Result[] {
  const byId = (list: Result[]) => new Map(list.map((r) => [r.facility.id, r]));
  const now = byId(fresh);
  const before = byId(loose);
  const kept = held.flatMap((id) => now.get(id) ?? before.get(id) ?? []);
  const was = new Set(held);
  const all = [...kept, ...fresh.filter((r) => !was.has(r.facility.id))];
  return [...all.filter((r) => !isPossible(r)), ...all.filter(isPossible)];
}

/** True when two lists show the same facilities in the same order. */
export const sameOrder = (a: Result[], b: Result[]) =>
  a.length === b.length && a.every((r, i) => r.facility.id === b[i]!.facility.id);

/** When any program in these results last sent an update. */
export function lastUpdate(results: Result[]): number | null {
  const times = results.flatMap((r) =>
    [...r.rows, ...r.others].flatMap((row) =>
      row.availability ? [row.availability.updatedAt] : [],
    ),
  );
  return times.length ? Math.max(...times) : null;
}
