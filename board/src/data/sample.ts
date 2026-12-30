// Made-up counts for the front-end version. Facilities and admission rules are real; every number here is not.
import directory from './directory.json';
import { LEVEL } from './levels';
import type {
  Availability,
  Board,
  BoardSource,
  Change,
  Decline,
  Facility,
  Program,
  Referral,
  Source,
  SpaceGroup,
  Viewer,
} from './types';
import { reported, shift, spacesLeft } from '../lib/counts';
import { freshnessOf } from '../lib/status';
import { generator } from '../lib/random';
import { countPhrase } from '../lib/format';

const HOUR = 3_600_000;
const MIN = 60_000;
const facilities = directory as unknown as Facility[];
const start = Date.now();

const BY: Record<Source, string> = {
  email: 'Front desk',
  ehr: 'Scheduled EHR report',
  portal: 'Admissions staff',
  caseworker: 'Caseworker at Pathways',
};
const isoDay = (daysAhead: number) => new Date(start + daysAhead * 24 * HOUR).toISOString();

function pickSource(r: number): Source {
  return r < 0.52 ? 'email' : r < 0.68 ? 'ehr' : r < 0.91 ? 'portal' : 'caseworker';
}

export function sampleAvailability(p: Program): Availability | undefined {
  if (p.level === 'SHELTER') return undefined; // Shelters start as Unknown until the county shares their data.
  const rand = generator(p.id);
  if (rand() < 0.1) return undefined;
  const level = LEVEL[p.level];
  const source = pickSource(rand());
  const spread = rand();
  const window = level.windowHours * HOUR;
  const age =
    spread < 0.78
      ? rand() ** 1.6 * window * 0.95
      : spread < 0.92
        ? (1 + rand()) * window
        : (2.1 + rand() * 2) * window;
  const base: Availability = {
    status: 'open',
    open: null,
    breakdown: [],
    waitlist: null,
    nextIntake: null,
    expected: null,
    updatedAt: start - Math.max(age, 3 * MIN),
    source,
    by: BY[source],
  };

  if (rand() < (level.unit === 'bed' ? 0.34 : 0.14)) {
    base.status = 'full';
    base.open = 0;
    if (rand() < 0.5) base.waitlist = 1 + Math.floor(rand() * 7);
    if (level.unit === 'bed' && rand() < 0.4)
      base.expected = { count: 1 + Math.floor(rand() * 2), on: isoDay(1 + Math.floor(rand() * 4)) };
    if (level.unit === 'intake') base.nextIntake = isoDay(10 + Math.floor(rand() * 12));
    return base;
  }
  if (level.unit === 'intake') {
    base.nextIntake = isoDay(Math.floor(rand() * 8));
    if (rand() < 0.45) base.open = 1 + Math.floor(rand() * 6);
    return base;
  }
  if (rand() < 0.16) return base;
  const max = Math.max(1, Math.min(9, Math.round((p.capacity ?? 24) * 0.25)));
  if (p.sex?.length === 2 && rand() < 0.85) {
    const men = Math.floor(rand() * (max + 1));
    const women = Math.floor(rand() * (max + 1));
    const groups: SpaceGroup[] = [
      { label: 'Male', sex: 'm', open: men },
      { label: 'Female', sex: 'f', open: women },
    ];
    if (men + women > 0) return { ...base, open: men + women, breakdown: groups };
  }
  base.open = 1 + Math.floor(rand() * max);
  return base;
}

function sampleHistory(f: Facility, availability: Board['availability']): Change[] {
  const changes: Change[] = [];
  for (const p of f.programs) {
    const now = availability[p.id];
    if (!now) continue;
    const rand = generator(`${p.id}:history`);
    const unit = LEVEL[p.level].unit;
    let at = now.updatedAt;
    let to = countPhrase(now, unit);
    for (let i = 0; i < 3; i++) {
      const n = Math.floor(rand() * 6);
      const from = countPhrase({ status: n ? 'open' : 'full', open: n }, unit);
      const source = i === 0 ? now.source : pickSource(rand());
      if (from !== to)
        changes.push({ id: `${p.id}:${i}`, programId: p.id, at, source, by: BY[source], from, to });
      to = from;
      at -= LEVEL[p.level].windowHours * HOUR * (0.4 + rand() * 0.6);
    }
  }
  return changes.sort((a, b) => b.at - a.at);
}

/** The made-up person using the board, and the colleagues whose referrals they can see. */
const VIEWER: Viewer = { name: BY.caseworker, team: 'Pathways' };
const COLLEAGUES = ['Night shift caseworker', 'Weekend caseworker', 'Intake coordinator'];
const USER = VIEWER.name;
const changes: Change[] = [];
let declines: Decline[] = [];
let board: Board | null = null;
let serial = 0;
/** How things stood before the last referral, decline or count, so that one save can be taken back. */
let beforeLast: { board: Board; changes: number; declines: Decline[] } | null = null;

/** Referrals colleagues logged over the last few days, so the shared list starts with something in it. */
function sampleTeamReferrals(availability: Board['availability']): Referral[] {
  const rand = generator('team referrals');
  const beds = facilities
    .filter((f) => f.kind === 'treatment')
    .flatMap((f) => f.programs)
    .filter((p) => LEVEL[p.level].unit === 'bed');
  const states: Referral['state'][] = [
    'logged',
    'admitted',
    'logged',
    'noshow',
    'admitted',
    'declined',
    'admitted',
  ];
  return states.map((state, i) => {
    const p = beds[Math.floor(rand() * beds.length)]!;
    const a = availability[p.id];
    const at = start - (1.5 + i * 9 + rand() * 6) * HOUR;
    return {
      id: `t${i}`,
      programId: p.id,
      space: a?.breakdown[Math.floor(rand() * a.breakdown.length)]?.label ?? null,
      at,
      by: COLLEAGUES[i % COLLEAGUES.length]!,
      team: VIEWER.team,
      mine: false,
      searchMs: Math.round((2 + rand() * 13) * MIN),
      state,
      outcomeAt: state === 'logged' ? null : Math.min(start - MIN, at + (2 + rand() * 20) * HOUR),
      declineReason: state === 'declined' ? 'insurance' : null,
      // The made-up counts already allow for these, so they never move a count.
      tookFrom: null,
      // Still waiting on the card only if the program hasn't sent a newer count since.
      basis: a && a.updatedAt <= at ? a.updatedAt : 0,
    };
  });
}

function load(): Board {
  if (board) return board;
  const availability: Board['availability'] = {};
  for (const f of facilities)
    for (const p of f.programs) availability[p.id] = sampleAvailability(p);
  return (board = {
    facilities,
    availability,
    referrals: sampleTeamReferrals(availability),
    viewer: VIEWER,
    sample: true,
  });
}
const programOf = (id: string) => facilities.flatMap((f) => f.programs).find((p) => p.id === id)!;

/** Saves a new count and writes it to the activity log. */
function save(
  b: Board,
  programId: string,
  next: Availability,
  source: Change['source'],
  note?: string,
): Board {
  const unit = LEVEL[programOf(programId).level].unit;
  const before = b.availability[programId];
  changes.unshift({
    id: `c${++serial}`,
    programId,
    at: Date.now(),
    source,
    by: USER,
    from: before ? countPhrase(before, unit) : 'Unknown',
    to: countPhrase(next, unit),
    note: note || undefined,
  });
  return { ...b, availability: { ...b.availability, [programId]: next } };
}
/** A referral only moves a count the program itself hasn't replaced since. */
const sameCount = (b: Board, r: Referral) => {
  const a = b.availability[r.programId];
  return a && r.tookFrom === a.updatedAt ? a : undefined;
};
const giveBack = (b: Board, r: Referral): Board => {
  const a = sameCount(b, r);
  return a ? save(b, r.programId, shift(a, r.space, 1), 'referral', 'Space returned') : b;
};
/** Ends a referral that is still waiting. Anything else is left alone. */
const close = (
  b: Board,
  r: Referral,
  state: Referral['state'],
  declineReason: Referral['declineReason'] = null,
): Board => ({
  ...b,
  referrals: b.referrals.map((x) =>
    x.id === r.id ? { ...x, state, declineReason, outcomeAt: Date.now() } : x,
  ),
});
const waiting = (b: Board, id: string | undefined) =>
  b.referrals.find((r) => r.id === id && r.state === 'logged');
/** Called at the start of a save that Undo can take back. */
const remember = () => {
  beforeLast = { board: load(), changes: changes.length, declines };
};
/** Called at the start of any other save. Undo never reaches back past it. */
const forget = () => {
  beforeLast = null;
};

/** Keeps everything in memory, so a refresh starts over. */
export const sampleSource: BoardSource = {
  async getBoard() {
    return load();
  },
  async getActivity() {
    const original = Object.fromEntries(
      facilities.flatMap((f) => f.programs.map((p) => [p.id, sampleAvailability(p)])),
    );
    return [...changes, ...facilities.flatMap((f) => sampleHistory(f, original))].sort(
      (a, b) => b.at - a.at,
    );
  },
  async logReferral({ programId, space, searchMs }) {
    remember();
    let b = load();
    const a = b.availability[programId];
    const known =
      a &&
      freshnessOf(programOf(programId), a, Date.now()) !== 'expired' &&
      spacesLeft(a, space) > 0;
    if (a && known) b = save(b, programId, shift(a, space, -1), 'referral', 'Referral logged');
    const entry: Referral = {
      id: `r${++serial}`,
      programId,
      space,
      at: Date.now(),
      by: VIEWER.name,
      team: VIEWER.team,
      mine: true,
      searchMs,
      state: 'logged',
      outcomeAt: null,
      declineReason: null,
      tookFrom: known ? a.updatedAt : null,
      basis: a?.updatedAt ?? null,
    };
    return (board = { ...b, referrals: [entry, ...b.referrals] });
  },
  async cancelReferral(id) {
    forget();
    const b = load();
    const r = waiting(b, id);
    return r ? (board = close(giveBack(b, r), r, 'cancelled')) : b;
  },
  async markOutcome({ referralId, outcome }) {
    forget();
    const b = load();
    const r = waiting(b, referralId);
    if (!r) return b;
    // An admitted client is in the space, so it stays taken. A no-show frees it.
    return (board = close(outcome === 'admitted' ? b : giveBack(b, r), r, outcome));
  },
  async reopenReferral(id) {
    forget();
    let b = load();
    const r = b.referrals.find((x) => x.id === id && x.state !== 'logged');
    if (!r) return b;
    let tookFrom = r.tookFrom;
    // Every outcome but Admitted gave the space back, so take it again if it is still there.
    const a = r.state === 'admitted' ? undefined : sameCount(b, r);
    if (a) {
      const left = spacesLeft(a, r.space) > 0;
      if (left) b = save(b, r.programId, shift(a, r.space, -1), 'referral', 'Referral reopened');
      else tookFrom = null;
    }
    declines = declines.filter((d) => d.referralId !== id);
    return (board = {
      ...b,
      referrals: b.referrals.map((x) =>
        x.id === id ? { ...x, state: 'logged', outcomeAt: null, declineReason: null, tookFrom } : x,
      ),
    });
  },
  async logDecline({ programId, space, reason, rule, referralId }) {
    remember();
    let b = load();
    const r = waiting(b, referralId);
    declines = [
      {
        id: `d${++serial}`,
        programId,
        at: Date.now(),
        by: USER,
        reason,
        rule,
        referralId: r?.id ?? null,
      },
      ...declines,
    ];
    // A program that is full has no space to give back. Its count goes to zero instead.
    if (r) b = close(reason === 'full' ? b : giveBack(b, r), r, 'declined', reason);
    if (reason === 'full')
      b = save(
        b,
        programId,
        reported(b.availability[programId], [{ space, open: 0 }], Date.now(), USER),
        'caseworker',
        'Program said full',
      );
    return (board = b);
  },
  async reportCount({ programId, counts, note }) {
    remember();
    const b = load();
    return (board = save(
      b,
      programId,
      reported(b.availability[programId], counts, Date.now(), USER),
      'caseworker',
      note,
    ));
  },
  async undoLast() {
    if (!beforeLast) return load();
    // New log entries go on the front, so the ones that save added are the first few.
    changes.splice(0, changes.length - beforeLast.changes);
    declines = beforeLast.declines;
    board = beforeLast.board;
    forget();
    return board;
  },
};
