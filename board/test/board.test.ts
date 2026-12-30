import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { findAddresses, type StreetFile } from '../src/lib/address';
import { sampleSource } from '../src/data/sample';
import type { Availability, Facility, Program } from '../src/data/types';
import {
  chips,
  DEFAULT_SORT,
  FAIR_ORDER,
  matchProgram,
  NO_FILTERS,
  outOfSight,
  SORTS,
  readFilters,
  writeFilters,
  type Filters,
} from '../src/lib/filters';
import { openBySex, reported, spacesOf } from '../src/lib/counts';
import { duration } from '../src/lib/format';
import { typicalSearch } from '../src/lib/referrals';
import { admission, admissionRules } from '../src/lib/rules';
import { finish, NOT_SEARCHING, resume, SEARCH_BREAK_MS, step } from '../src/lib/searchClock';
import { holdOrder, sameOrder, search } from '../src/lib/search';
import { freshnessOf, stateOf } from '../src/lib/status';

const HOUR = 3_600_000;
const NOW = Date.UTC(2026, 11, 30, 15);
const program = (over: Partial<Program> = {}): Program => ({
  id: 'p',
  level: '3.5',
  ages: ['adults'],
  sex: ['f', 'm'],
  pops: [],
  payers: ['medicaid'],
  payersComplete: true,
  moud: [],
  capacity: 40,
  loca: true,
  phone: null,
  how: null,
  ...over,
});
const facility = (id: string, programs: Program[], over: Partial<Facility> = {}): Facility => ({
  id,
  kind: 'treatment',
  name: id,
  org: id,
  street: null,
  city: null,
  zip: null,
  outOfCounty: false,
  lat: null,
  lng: null,
  approx: false,
  phone: null,
  website: null,
  email: null,
  hours: null,
  languages: [],
  transport: false,
  courtOrdered: false,
  access: null,
  note: null,
  programs,
  ...over,
});
const update = (hoursAgo: number, over: Partial<Availability> = {}): Availability => ({
  status: 'open',
  open: 3,
  breakdown: [],
  waitlist: null,
  nextIntake: null,
  expected: null,
  updatedAt: NOW - hoursAgo * HOUR,
  source: 'email',
  by: 'x',
  ...over,
});
const q = (over: Partial<Filters>): Filters => ({ ...NO_FILTERS, ...over });

describe('freshness', () => {
  it('ages by level of care, then goes unknown past twice the window', () => {
    const p = program();
    expect(freshnessOf(p, update(23), NOW)).toBe('fresh');
    expect(freshnessOf(p, update(25), NOW)).toBe('aging');
    expect(freshnessOf(p, update(49), NOW)).toBe('expired');
    expect(stateOf(p, update(49), NOW)).toMatchObject({ status: 'unknown', open: null });
    expect(freshnessOf(program({ level: '3.7-WM' }), update(13), NOW)).toBe('aging');
    expect(freshnessOf(program({ level: '1.0' }), update(24 * 6), NOW)).toBe('fresh');
    expect(freshnessOf(p, undefined, NOW)).toBe('never');
  });
  it('ages a caseworker report after 4 hours', () => {
    expect(freshnessOf(program(), update(5, { source: 'caseworker' }), NOW)).toBe('aging');
  });
  it('counts only the spaces for the sex being searched', () => {
    const a = update(1, {
      open: 8,
      breakdown: [
        { label: 'Men', sex: 'm', open: 0 },
        { label: 'Women', sex: 'f', open: 8 },
      ],
    });
    expect(stateOf(program(), a, NOW, 'm')).toMatchObject({ status: 'full', open: 0 });
    expect(stateOf(program(), a, NOW, 'f')).toMatchObject({ status: 'open', open: 8 });
  });
});

describe('male and female counts', () => {
  const split = update(1, {
    open: 8,
    breakdown: [
      { label: 'Male', sex: 'm', open: 0 },
      { label: 'Female', sex: 'f', open: 8 },
    ],
  });
  it('says who each space is for and never guesses a split', () => {
    expect(openBySex(program(), split, 8, null)).toEqual([
      ['m', 0],
      ['f', 8],
    ]);
    expect(openBySex(program(), split, 8, 'f')).toEqual([['f', 8]]);
    expect(openBySex(program({ sex: ['f'] }), update(1), 3, null)).toEqual([['f', 3]]);
    expect(openBySex(program(), update(1), 3, null)).toEqual([['unsaid', 3]]);
    expect(openBySex(program({ sex: null }), update(1), 3, null)).toEqual([['unsaid', 3]]);
    expect(openBySex(program({ level: '1.0' }), update(1), 3, null)).toEqual([['any', 3]]);
    expect(openBySex(program(), update(1, { open: null }), null, null)).toEqual([]);
  });
  it('asks for male and female beds apart, even when the last count was one total', () => {
    expect(spacesOf(program(), undefined)).toEqual(['Male', 'Female']);
    expect(spacesOf(program({ sex: ['m'] }), undefined)).toEqual([null]);
    const a = reported(
      undefined,
      [
        { space: 'Male', open: 2 },
        { space: 'Female', open: 0 },
      ],
      NOW,
      'x',
    );
    expect(a).toMatchObject({ open: 2, status: 'open' });
    expect(openBySex(program(), a, a.open, null)).toEqual([
      ['m', 2],
      ['f', 0],
    ]);
  });
});

describe('who a facility takes', () => {
  it('says the facility-wide facts and leaves each level’s rules to its program', () => {
    const hospital = admission(facility('h', []), [
      program({ level: '4-WM' }),
      program({ level: '4.0' }),
    ]);
    expect(hospital).toEqual({
      levels: 'WM 4 · 4',
      who: 'Male and female, adults',
      access: null,
      insurance: 'Medicaid',
    });
    expect(admission(facility('x', []), [program({ sex: null })]).who).toBe(
      'Sex not confirmed, adults',
    );
  });

  it('opens each program’s rules with what its level requires and takes', () => {
    const rehab = admissionRules(facility('h', []), program({ level: '4.0' }));
    expect(rehab.slice(0, 2)).toEqual([
      {
        label: 'Requires',
        value: 'Already through detox, relapsed, and needs medical treatment',
        source: 'Standard LOCA criteria, ask about their own',
      },
      {
        label: 'Takes',
        value: 'People who need medical stabilization',
        source: 'Standard LOCA criteria, ask about their own',
      },
    ]);
    // A shelter has no placement criteria, so it has no Requires line.
    const shelter = admissionRules(facility('s', []), program({ level: 'SHELTER' }));
    expect(shelter.map((r) => r.label).slice(0, 2)).toEqual(['Takes', 'Ages']);
    // "Ask about" is what the directory says to ask. With nothing to say, it isn't a line at all.
    expect(rehab.some((r) => r.label === 'Ask about')).toBe(false);
    expect(
      admissionRules(facility('h', []), program({ level: '4.0', how: 'Call admissions first' })).at(
        -1,
      ),
    ).toMatchObject({ label: 'Ask about', value: 'Call admissions first' });
    // A rule nobody confirmed stays in the list with no value, so the screen can say to ask.
    expect(rehab.find((r) => r.label === 'Pending charges')).toEqual({
      label: 'Pending charges',
      value: null,
      source: null,
    });
  });
});

describe('filter tags', () => {
  const picked: Filters = {
    ...NO_FILTERS,
    types: ['detox'],
    sex: 'f',
    openNow: true,
    levels: ['3.5'],
    facilities: ['a'],
    payer: 'medicaid',
    pops: ['veterans'],
  };
  const all = chips(picked, (id) => `Facility ${id}`);
  const labels = (moreOpen: boolean) => outOfSight(all, moreOpen).map((chip) => chip.label);

  it('tags only the filters that are out of sight', () => {
    expect(all).toHaveLength(7);
    // Type, sex and Open now show as filled-in buttons, so they never get a tag.
    expect(labels(false)).toEqual([
      '3.5 Residential rehab',
      'Facility a',
      'Medicaid (HealthChoices)',
      'Veteran',
    ]);
    // With More filters open, what is picked in there can be seen. A dropdown still hides its picks.
    expect(labels(true)).toEqual(['3.5 Residential rehab', 'Facility a']);
  });
  it('removes one filter per tag', () => {
    const medicaid = all.find((chip) => chip.key === 'payer')!;
    expect(medicaid.without).toEqual({ ...picked, payer: null });
  });
});

describe('matching', () => {
  const f = facility('f', []);
  it('rules out on a known no, and keeps an unknown as possible', () => {
    expect(matchProgram(f, program({ sex: ['f'] }), q({ sex: 'm' })).verdict).toBe('no');
    expect(matchProgram(f, program({ sex: null }), q({ sex: 'm' }))).toEqual({
      verdict: 'maybe',
      unknown: ['sex'],
    });
    expect(matchProgram(f, program(), q({ payer: 'private' })).verdict).toBe('no');
    expect(
      matchProgram(f, program({ payersComplete: false }), q({ payer: 'private' })).verdict,
    ).toBe('maybe');
    expect(matchProgram(f, program(), q({ payer: 'medicare' })).verdict).toBe('maybe');
    expect(matchProgram(f, program({ sex: ['m'] }), q({ pops: ['pregnant'] })).verdict).toBe('no');
  });
  it('round-trips through the page address and ignores junk', () => {
    const filters = q({
      types: ['detox', 'shelter'],
      sex: 'f',
      levels: ['3.7-WM', '4-WM'],
      openNow: true,
      payer: 'medicaid',
      pops: ['pregnant'],
      justice: ['court'],
      outside: 'hide',
    });
    expect(readFilters(writeFilters(new URLSearchParams('zip=15222'), filters))).toEqual(filters);
    expect(readFilters(new URLSearchParams('type=nope&level=9,3.5'))).toEqual(
      q({ levels: ['3.5'] }),
    );
  });
});

describe('facility types', () => {
  it('shows every type someone picks', () => {
    const f = facility('f', []);
    const both = q({ types: ['residential', 'shelter'] });
    expect(matchProgram(f, program(), both).verdict).toBe('yes');
    expect(matchProgram(f, program({ level: 'SHELTER' }), both).verdict).toBe('yes');
    expect(matchProgram(f, program({ level: '1.0' }), both).verdict).toBe('no');
  });
});

describe('ordering', () => {
  const facilities = Array.from({ length: 10 }, (_, i) =>
    facility(`f${i}`, [program({ id: `p${i}` })]),
  );
  const board = (a: (i: number) => Availability | undefined) => ({
    facilities,
    sample: true,
    referrals: [],
    viewer: { name: 'Tester', team: 'Test team' },
    availability: Object.fromEntries(facilities.map((_, i) => [`p${i}`, a(i)])),
  });
  it('puts open first, then unknown or stale, then full', () => {
    const b = board((i) =>
      i < 3
        ? update(1, { status: 'full', open: 0 })
        : i < 5
          ? undefined
          : i < 7
            ? update(30)
            : update(1),
    );
    const order = search(b, NO_FILTERS, 'fair', null, 's', NOW).map((r) =>
      Number(r.facility.id.slice(1)),
    );
    expect(order.slice(0, 3).every((i) => i >= 7)).toBe(true);
    expect(order.slice(3, 7).every((i) => i >= 3 && i < 7)).toBe(true);
    expect(order.slice(7).every((i) => i < 3)).toBe(true);
  });
  it('gives equal matches an equal chance at the top, whatever their size', () => {
    const b = board((i) => update(1, { open: i + 1 }));
    const top = new Array(10).fill(0);
    for (let s = 0; s < 1000; s++)
      for (const r of search(b, NO_FILTERS, 'fair', null, `s${s}`, NOW).slice(0, 3))
        top[Number(r.facility.id.slice(1))]++;
    expect(Math.min(...top)).toBeGreaterThan(240);
    expect(Math.max(...top)).toBeLessThan(360);
    expect(search(b, NO_FILTERS, 'fair', null, 'same', NOW)).toEqual(
      search(b, NO_FILTERS, 'fair', null, 'same', NOW),
    );
  });
  it('starts with open first, then the most recent update, the same way every time', () => {
    expect(FAIR_ORDER).toBe(false);
    expect(SORTS).not.toContain('fair');
    expect(DEFAULT_SORT).toBe('status');
    // f0 to f2 full, f3 and f4 never heard from, f5 and f6 stale, f7 to f9 open and fresh.
    const b = board((i) =>
      i < 3
        ? update(1, { status: 'full', open: 0 })
        : i < 5
          ? undefined
          : i < 7
            ? update(30)
            : update(10 - i, { open: i }),
    );
    const order = (seed: string) =>
      search(b, NO_FILTERS, DEFAULT_SORT, null, seed, NOW).map((r) => r.facility.id);
    // Inside the open group the newest update leads, not the biggest count.
    expect(order('a').slice(0, 3)).toEqual(['f9', 'f8', 'f7']);
    expect(order('a').slice(3, 7).sort()).toEqual(['f3', 'f4', 'f5', 'f6']);
    expect(order('a').slice(7).sort()).toEqual(['f0', 'f1', 'f2']);
    expect(order('a')).toEqual(order('b'));
    // Ties in the other orders are settled the same way, with no shuffle.
    const tied = board(() => update(1, { open: 2 }));
    const byCount = (seed: string) =>
      search(tied, NO_FILTERS, 'open', null, seed, NOW).map((r) => r.facility.id);
    expect(byCount('a')).toEqual(byCount('b'));
  });
  it('lists confirmed matches before possible ones in every order', () => {
    // Only f0 and f1 say they offer transport. The rest might, so they are possible matches.
    const sites = Array.from({ length: 6 }, (_, i) =>
      facility(`f${i}`, [program({ id: `p${i}` })], { transport: i < 2 }),
    );
    const b = {
      facilities: sites,
      sample: true,
      referrals: [],
      viewer: { name: 'Tester', team: 'Test team' },
      // The possible ones are newer and have more room, so only the rule can put them second.
      availability: Object.fromEntries(
        sites.map((_, i) => [`p${i}`, update(i < 2 ? 5 - i : 1, { open: i + 1 })]),
      ),
    };
    for (const sort of ['status', 'fair', 'open', 'recent'] as const) {
      const found = search(b, q({ transport: true }), sort, null, 's', NOW);
      expect(found.map((r) => r.possible.length > 0)).toEqual([
        false,
        false,
        true,
        true,
        true,
        true,
      ]);
      if (sort === 'open')
        expect(found.map((r) => r.facility.id)).toEqual(['f1', 'f0', 'f5', 'f4', 'f3', 'f2']);
    }
  });
  it('drops stale rows from "open now" and ranks by count only when asked', () => {
    const b = board((i) => (i === 9 ? update(30) : update(1, { open: i })));
    const open = search(b, q({ openNow: true }), 'open', null, 's', NOW).map((r) => r.facility.id);
    expect(open).not.toContain('f9');
    expect(open.slice(0, 2)).toEqual(['f8', 'f7']);
  });
  it('keeps every card in place when a count changes, until the list is asked for again', () => {
    const ids = (list: { facility: Facility }[]) => list.map((r) => r.facility.id);
    const openNow = q({ openNow: true });
    const run = (b: ReturnType<typeof board>, filters = openNow) =>
      search(b, filters, DEFAULT_SORT, null, 's', NOW);
    // Every program open, updated i+1 hours ago: f0 is the newest, so it is first.
    const before = run(board((i) => update(i + 1)));
    const held = ids(before);
    expect(held.slice(0, 3)).toEqual(['f0', 'f1', 'f2']);

    // f1 fills. With Open now on, a fresh search drops it.
    const filled = board((i) => (i === 1 ? update(0, { status: 'full', open: 0 }) : update(i + 1)));
    const fresh = run(filled);
    expect(ids(fresh)).not.toContain('f1');
    // Held, it stays second and shows as full. The list no longer matches a fresh search.
    const inPlace = holdOrder(fresh, run(filled, NO_FILTERS), held);
    expect(ids(inPlace)).toEqual(held);
    expect(inPlace[1]!.status).toBe('full');
    expect(sameOrder(inPlace, fresh)).toBe(false);

    // f9 gets a new count, which would put it first. Held, nothing moves.
    const bumped = run(board((i) => (i === 9 ? update(0) : update(i + 1))));
    expect(ids(bumped)[0]).toBe('f9');
    expect(ids(holdOrder(bumped, [], held))).toEqual(held);

    // A facility that newly fits goes to the end, and one that is gone for good is left out.
    const without = held.filter((id) => id !== 'f5');
    expect(ids(holdOrder(before, [], without))).toEqual([...without, 'f5']);
    expect(ids(holdOrder(before.slice(1), [], held))).toEqual(held.slice(1));
    expect(sameOrder(holdOrder(before, [], held), before)).toBe(true);
  });
  it('keeps confirmed matches ahead of possible ones in a held list', () => {
    const mixed = [
      facility('sure', [program({ id: 'a' })], { transport: true }),
      facility('maybe', [program({ id: 'b' })]),
      facility('new-sure', [program({ id: 'c' })], { transport: true }),
    ];
    const b = {
      facilities: mixed,
      sample: true,
      referrals: [],
      viewer: { name: 'Tester', team: 'Test team' },
      availability: { a: update(3), b: update(2), c: update(1) },
    };
    const fresh = search(b, q({ transport: true }), DEFAULT_SORT, null, 's', NOW);
    // "new-sure" wasn't on screen before. It joins the confirmed group, not the end of the page.
    const held = holdOrder(fresh, [], ['sure', 'maybe']);
    expect(held.map((r) => r.facility.id)).toEqual(['sure', 'new-sure', 'maybe']);
  });
});

describe('sample board', () => {
  it('covers treatment and shelters, hides nothing silently, and never beats licensed capacity', async () => {
    const b = await sampleSource.getBoard();
    expect(b.sample).toBe(true);
    expect(search(b, q({ outside: 'all' }), 'fair', null, 's', Date.now())).toHaveLength(
      b.facilities.length,
    );
    for (const f of b.facilities) {
      if (f.kind === 'shelter') expect(f.programs.every((p) => !b.availability[p.id])).toBe(true);
      for (const p of f.programs) {
        const a = b.availability[p.id];
        if (a?.open && p.capacity) expect(a.open).toBeLessThanOrEqual(p.capacity);
        if (a?.breakdown.length) expect(a.breakdown.reduce((n, g) => n + g.open, 0)).toBe(a.open);
      }
    }
  });
});

describe('place', () => {
  const at = (
    id: string,
    lat: number | null,
    over: Partial<Facility> = {},
    level: Program['level'] = '3.5',
  ) => facility(id, [program({ id: `${id}:p`, level })], { lat, lng: lat && -80, ...over });
  const board = {
    facilities: [
      at('near', 40.45),
      at('far', 40.9),
      at('unlisted', null),
      at('out-res', 40.46, { outOfCounty: true }),
      at('out-op', 40.46, { outOfCounty: true }, '1.0'),
    ],
    availability: {},
    referrals: [],
    viewer: { name: 'Tester', team: 'Test team' },
    sample: true,
  };
  const ids = (filters: Filters, within: number | null) =>
    search(board, filters, 'distance', { lat: 40.44, lng: -80 }, 's', NOW, within).map(
      (r) => r.facility.id,
    );
  it('pares the list down by distance but keeps a site with no listed address', () => {
    expect(ids(NO_FILTERS, 10)).toEqual(['near', 'out-res', 'unlisted']);
    expect(ids(NO_FILTERS, 50)).toContain('far');
  });
  it('shows out-of-county sites for residential and detox by default, and a filter hides them', () => {
    expect(ids(q({ outside: 'all' }), null)).toContain('out-op');
    expect(ids(NO_FILTERS, null)).not.toContain('out-op');
    expect(ids(q({ outside: 'hide' }), null)).not.toContain('out-res');
    expect(ids(q({ facilities: ['out-op'] }), null)).toEqual(['out-op']);
  });
  it('finds a typed address however it is written', () => {
    const file = JSON.parse(readFileSync('public/map/streets.json', 'utf8')) as StreetFile;
    for (const text of ['435 shady ave', '435 Shady Avenue, Pittsburgh, PA 15206']) {
      const [hit] = findAddresses(file, text);
      expect(hit!.label).toBe('435 Shady Avenue, Pittsburgh 15206');
      expect(hit!.lat).toBeCloseTo(40.455, 2);
    }
    expect(findAddresses(file, '700 second ave')[0]!.label).toContain('2nd Avenue, Pittsburgh');
    expect(findAddresses(file, 'zzzz street')).toEqual([]);
  });
});

describe('logging', () => {
  it('takes a space, gives it back, and keeps every change in the log', async () => {
    const b = await sampleSource.getBoard();
    const f = b.facilities
      .flatMap((x) => x.programs)
      .find((p) => {
        const a = b.availability[p.id];
        return (
          a && a.breakdown.some((g) => g.open > 1) && freshnessOf(p, a, Date.now()) === 'fresh'
        );
      })!;
    const before = b.availability[f.id]!;
    const space = before.breakdown.find((g) => g.open > 1)!.label;
    const after = await sampleSource.logReferral({ programId: f.id, space, searchMs: null });
    expect(after.availability[f.id]).toMatchObject({
      open: before.open! - 1,
      updatedAt: before.updatedAt,
    });
    const back = await sampleSource.cancelReferral(after.referrals[0]!.id);
    expect(back.availability[f.id]).toEqual(before);
    const again = await sampleSource.logReferral({ programId: f.id, space, searchMs: null });
    const full = await sampleSource.logDecline({
      programId: f.id,
      space,
      reason: 'full',
      rule: null,
      referralId: again.referrals[0]!.id,
    });
    expect(full.availability[f.id]!.breakdown.find((g) => g.label === space)!.open).toBe(0);
    expect(full.availability[f.id]!.source).toBe('caseworker');
    expect(full.referrals[0]!.state).toBe('declined');
    const cancelled = await sampleSource.cancelReferral(again.referrals[0]!.id);
    expect(cancelled.availability[f.id]).toEqual(full.availability[f.id]);
    expect(
      (await sampleSource.getActivity())
        .filter((c) => c.programId === f.id && c.at >= NOW - 1e12)
        .slice(0, 4)
        .map((c) => c.source),
    ).toEqual(['caseworker', 'referral', 'referral', 'referral']);
  });
  it('takes back the last referral, decline or count, and nothing older', async () => {
    const b = await sampleSource.getBoard();
    const p = b.facilities
      .flatMap((x) => x.programs)
      .find((x) => {
        const a = b.availability[x.id];
        return (
          a && a.breakdown.some((g) => g.open > 1) && freshnessOf(x, a, Date.now()) === 'fresh'
        );
      })!;
    const before = b.availability[p.id]!;
    const space = before.breakdown.find((g) => g.open > 1)!.label;
    const logLength = async () => (await sampleSource.getActivity()).length;
    const log = await logLength();

    // A referral: the space, the list and the activity log all go back.
    const referred = await sampleSource.logReferral({ programId: p.id, space, searchMs: null });
    expect(referred.referrals).toHaveLength(b.referrals.length + 1);
    expect(await logLength()).toBe(log + 1);
    const noReferral = await sampleSource.undoLast();
    expect(noReferral.referrals).toEqual(b.referrals);
    expect(noReferral.availability[p.id]).toEqual(before);
    expect(await logLength()).toBe(log);
    // There is only one step back.
    expect(await sampleSource.undoLast()).toBe(noReferral);

    // A count heard by phone.
    const counted = await sampleSource.reportCount({
      programId: p.id,
      counts: [{ space, open: 0 }],
      note: '',
    });
    expect(counted.availability[p.id]!.source).toBe('caseworker');
    expect((await sampleSource.undoLast()).availability[p.id]).toEqual(before);
    expect(await logLength()).toBe(log);

    // A decline because the program is full, which had set its count to zero.
    const declined = await sampleSource.logDecline({
      programId: p.id,
      space,
      reason: 'full',
      rule: null,
    });
    expect(declined.availability[p.id]!.breakdown.find((g) => g.label === space)!.open).toBe(0);
    expect((await sampleSource.undoLast()).availability[p.id]).toEqual(before);

    // Anything else saved in between ends the chance: Undo never skips back over it.
    const again = await sampleSource.logReferral({ programId: p.id, space, searchMs: null });
    const admitted = await sampleSource.markOutcome({
      referralId: again.referrals[0]!.id,
      outcome: 'admitted',
    });
    expect(await sampleSource.undoLast()).toBe(admitted);
    await sampleSource.reopenReferral(again.referrals[0]!.id);
    await sampleSource.cancelReferral(again.referrals[0]!.id);
  });
  it('marks an outcome by hand: admitted keeps the space, the rest give it back, and undo reopens', async () => {
    const b = await sampleSource.getBoard();
    const p = b.facilities
      .flatMap((x) => x.programs)
      .find((x) => {
        const a = b.availability[x.id];
        return (
          a && a.breakdown.some((g) => g.open > 1) && freshnessOf(x, a, Date.now()) === 'fresh'
        );
      })!;
    const before = b.availability[p.id]!;
    const space = before.breakdown.find((g) => g.open > 1)!.label;
    const logged = await sampleSource.logReferral({ programId: p.id, space, searchMs: null });
    const taken = logged.availability[p.id]!;
    const id = logged.referrals[0]!.id;
    expect(logged.referrals[0]).toMatchObject({ state: 'logged', outcomeAt: null });

    const admitted = await sampleSource.markOutcome({ referralId: id, outcome: 'admitted' });
    expect(admitted.referrals[0]).toMatchObject({ state: 'admitted', declineReason: null });
    expect(admitted.referrals[0]!.outcomeAt).not.toBeNull();
    expect(admitted.availability[p.id]).toEqual(taken);
    // Once it has an outcome, only Undo changes it.
    expect(await sampleSource.cancelReferral(id)).toBe(admitted);
    expect(await sampleSource.markOutcome({ referralId: id, outcome: 'noshow' })).toBe(admitted);

    const reopened = await sampleSource.reopenReferral(id);
    expect(reopened.referrals[0]).toMatchObject({ state: 'logged', outcomeAt: null });
    expect(reopened.availability[p.id]).toEqual(taken);

    const noShow = await sampleSource.markOutcome({ referralId: id, outcome: 'noshow' });
    expect(noShow.referrals[0]!.state).toBe('noshow');
    expect(noShow.availability[p.id]).toEqual(before);
    // Undoing a no-show takes the space again.
    expect((await sampleSource.reopenReferral(id)).availability[p.id]).toEqual(taken);

    const declined = await sampleSource.logDecline({
      programId: p.id,
      space,
      reason: 'insurance',
      rule: null,
      referralId: id,
    });
    expect(declined.referrals[0]).toMatchObject({ state: 'declined', declineReason: 'insurance' });
    expect(declined.availability[p.id]).toEqual(before);
    const undone = await sampleSource.reopenReferral(id);
    expect(undone.referrals[0]).toMatchObject({ state: 'logged', declineReason: null });
    expect(undone.availability[p.id]).toEqual(taken);
    // Leave the board as it was found.
    expect((await sampleSource.cancelReferral(id)).availability[p.id]).toEqual(before);
  });
  it('does not give a space back to a count the program has replaced', async () => {
    const b = await sampleSource.getBoard();
    const p = b.facilities
      .flatMap((x) => x.programs)
      .find((x) => {
        const a = b.availability[x.id];
        return (
          a && !a.breakdown.length && (a.open ?? 0) > 1 && freshnessOf(x, a, Date.now()) === 'fresh'
        );
      })!;
    const logged = await sampleSource.logReferral({ programId: p.id, space: null, searchMs: null });
    const id = logged.referrals[0]!.id;
    const heard = await sampleSource.reportCount({
      programId: p.id,
      counts: [{ space: null, open: 5 }],
      note: '',
    });
    expect(heard.availability[p.id]!.open).toBe(5);
    const noShow = await sampleSource.markOutcome({ referralId: id, outcome: 'noshow' });
    expect(noShow.availability[p.id]!.open).toBe(5);
    expect((await sampleSource.reopenReferral(id)).availability[p.id]!.open).toBe(5);
  });
  it('never invents a count for a program that gave none', async () => {
    const b = await sampleSource.getBoard();
    const shelter = b.facilities.find((x) => x.kind === 'shelter')!.programs[0]!;
    const after = await sampleSource.logReferral({
      programId: shelter.id,
      space: null,
      searchMs: null,
    });
    expect(after.availability[shelter.id]).toBeUndefined();
    expect(after.referrals[0]!.tookFrom).toBeNull();
  });
});

describe('team referrals and search time', () => {
  const MIN = 60_000;
  it("shows the whole organization's referrals, and marks the ones the viewer logged", async () => {
    const b = await sampleSource.getBoard();
    expect(b.viewer.team).toBe('Pathways');
    const colleagues = b.referrals.filter((r) => !r.mine);
    expect(colleagues.length).toBeGreaterThan(3);
    expect(colleagues.every((r) => r.team === b.viewer.team && r.by !== b.viewer.name)).toBe(true);
    // Colleagues' sample referrals never hold a space, so marking one moves no count.
    const waiting = colleagues.find((r) => r.state === 'logged')!;
    const before = b.availability[waiting.programId];
    const marked = await sampleSource.markOutcome({ referralId: waiting.id, outcome: 'noshow' });
    expect(marked.referrals.find((r) => r.id === waiting.id)!.state).toBe('noshow');
    expect(marked.availability[waiting.programId]).toEqual(before);
    await sampleSource.reopenReferral(waiting.id);

    const shelter = b.facilities.find((x) => x.kind === 'shelter')!.programs[0]!;
    const after = await sampleSource.logReferral({
      programId: shelter.id,
      space: null,
      searchMs: 4 * MIN,
    });
    expect(after.referrals[0]).toMatchObject({
      mine: true,
      team: 'Pathways',
      by: b.viewer.name,
      searchMs: 4 * MIN,
    });
  });
  it('times a search from the first step to the logged referral', () => {
    const t0 = 1_000_000;
    let clock = step(NOT_SEARCHING, t0);
    clock = step(clock, t0 + 3 * MIN);
    clock = step(clock, t0 + 9 * MIN);
    const done = finish(clock, t0 + 10 * MIN);
    expect(done.ms).toBe(10 * MIN);
    // The next search starts from nothing.
    expect(done.clock).toEqual(NOT_SEARCHING);
    expect(finish(step(done.clock, t0 + 12 * MIN), t0 + 15 * MIN).ms).toBe(3 * MIN);
  });
  it('carries a search on when its referral is taken back', () => {
    const t0 = 1_000_000;
    const before = step(step(NOT_SEARCHING, t0), t0 + 4 * MIN);
    // Logged at 4 minutes, undone a moment later, logged for another place at 7 minutes.
    const resumed = resume(before, t0 + 4 * MIN + 5000);
    expect(finish(resumed, t0 + 7 * MIN).ms).toBe(7 * MIN);
    // With no search to go back to, a new one starts.
    expect(finish(resume(NOT_SEARCHING, t0), t0 + 2 * MIN).ms).toBe(2 * MIN);
  });
  it('starts a new search after a long break', () => {
    const t0 = 1_000_000;
    const back = t0 + 5 * MIN + SEARCH_BREAK_MS + 1;
    let clock = step(step(NOT_SEARCHING, t0), t0 + 5 * MIN);
    clock = step(clock, back);
    expect(finish(clock, back + 2 * MIN).ms).toBe(2 * MIN);
    // Just inside the break, it is still the same search.
    const same = step(step(NOT_SEARCHING, t0), t0 + SEARCH_BREAK_MS);
    expect(finish(same, t0 + SEARCH_BREAK_MS + MIN).ms).toBe(SEARCH_BREAK_MS + MIN);
    // A referral logged with no step before it has no time to report beyond zero.
    expect(finish(NOT_SEARCHING, t0).ms).toBe(0);
  });
  it('reports the middle search time, leaving out cancelled and untimed referrals', async () => {
    const [sample] = (await sampleSource.getBoard()).referrals;
    const timed = (searchMs: number | null, state = 'logged' as const) => ({
      ...sample!,
      searchMs,
      state,
    });
    expect(typicalSearch([])).toBeNull();
    expect(typicalSearch([timed(null)])).toBeNull();
    expect(typicalSearch([timed(2 * MIN), timed(9 * MIN), timed(4 * MIN)])).toEqual({
      ms: 4 * MIN,
      count: 3,
    });
    expect(typicalSearch([timed(2 * MIN), timed(4 * MIN)])!.ms).toBe(3 * MIN);
    expect(
      typicalSearch([timed(2 * MIN), { ...timed(50 * MIN), state: 'cancelled' }, timed(null)]),
    ).toEqual({ ms: 2 * MIN, count: 1 });
    expect([20_000, 6 * MIN, 60 * MIN, 65 * MIN].map(duration)).toEqual([
      'under 1 min',
      '6 min',
      '1 hr',
      '1 hr 5 min',
    ]);
  });
});
