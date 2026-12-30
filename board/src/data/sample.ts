// Made-up counts for the front-end version. Facilities and admission rules are real; every number here is not.
import directory from './directory.json';
import { LEVEL } from './levels';
import type { Availability, Board, BoardSource, Change, Facility, Program, Source, SpaceGroup } from './types';
import { generator } from '../lib/random';
import { countPhrase } from '../lib/format';

const HOUR = 3_600_000;
const MIN = 60_000;
const facilities = directory as unknown as Facility[];
const start = Date.now();

const BY: Record<Source, string> = {
  email: 'Front desk', ehr: 'Scheduled EHR report', portal: 'Admissions staff', caseworker: 'Caseworker at Pathways',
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
  const age = spread < 0.78 ? rand() ** 1.6 * window * 0.95 : spread < 0.92 ? (1 + rand()) * window : (2.1 + rand() * 2) * window;
  const base: Availability = {
    status: 'open', open: null, breakdown: [], waitlist: null, nextIntake: null, expected: null,
    updatedAt: start - Math.max(age, 3 * MIN), source, by: BY[source],
  };

  if (rand() < (level.unit === 'bed' ? 0.34 : 0.14)) {
    base.status = 'full';
    base.open = 0;
    if (rand() < 0.5) base.waitlist = 1 + Math.floor(rand() * 7);
    if (level.unit === 'bed' && rand() < 0.4) base.expected = { count: 1 + Math.floor(rand() * 2), on: isoDay(1 + Math.floor(rand() * 4)) };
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
  if (p.sex?.length === 2 && rand() < 0.65) {
    const men = Math.floor(rand() * (max + 1));
    const women = Math.floor(rand() * (max + 1));
    const groups: SpaceGroup[] = [{ label: 'Men', sex: 'm', open: men }, { label: 'Women', sex: 'f', open: women }];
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
      changes.push({ id: `${p.id}:${i}`, programId: p.id, at, source, by: BY[source], from, to });
      to = from;
      at -= LEVEL[p.level].windowHours * HOUR * (0.4 + rand() * 0.6);
    }
  }
  return changes.sort((a, b) => b.at - a.at);
}

export const sampleSource: BoardSource = {
  async getBoard() {
    const availability: Board['availability'] = {};
    for (const f of facilities) for (const p of f.programs) availability[p.id] = sampleAvailability(p);
    return { facilities, availability, sample: true };
  },
  async getHistory(facilityId) {
    const f = facilities.find((x) => x.id === facilityId);
    if (!f) return [];
    return sampleHistory(f, Object.fromEntries(f.programs.map((p) => [p.id, sampleAvailability(p)])));
  },
};
