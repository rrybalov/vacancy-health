import { LEVEL, levelOrder } from '../data/levels';
import type { Availability, Board, Facility, Program } from '../data/types';
import { type Filters, matchFacility, matchProgram, type Match, type Sort } from './filters';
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

/** Open first, then unknown or stale, then full. */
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
  // Fair order: inside a tier, everyone is shuffled per search, never ranked by size, name or popularity.
  const shuffled = (r: Result) => hash(`${seed}:${r.facility.id}`);
  const fair = (a: Result, b: Result) => tier(a) - tier(b) || shuffled(a) - shuffled(b);
  const by: Record<Sort, (a: Result, b: Result) => number> = {
    fair,
    distance: (a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity) || fair(a, b),
    open: (a, b) => b.beds + b.intakes - (a.beds + a.intakes) || fair(a, b),
    recent: (a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || fair(a, b),
  };
  return results.sort((a, b) => by[sort](a, b) || 0);
}
