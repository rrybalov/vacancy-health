import { LEVEL, type BedType, type LevelCode, LEVELS, BED_TYPES } from '../data/levels';
import type { AgeGroup, Facility, Moud, Payer, Population, Program, Sex } from '../data/types';

export type Justice = 'court' | 'probation' | 'pending' | 'arson' | 'sexual' | 'violent';
/** Out-of-county sites: "beds" is the default, residential and withdrawal levels only. */
export type Outside = 'beds' | 'all' | 'hide';
export type PayerChoice = Exclude<Payer, 'selfpay'>;

/**
 * Fair order shuffles equal matches for every search, so large and small providers get the same
 * chance to be seen (PRD feature 5). It is off until the county decides how it should work.
 * Set this to true to offer it under Sort again. To make it the starting order too, set
 * DEFAULT_SORT to 'fair'.
 */
export const FAIR_ORDER: boolean = false;

/**
 * On a phone, the filter box folds to one row that names what is on, once a search is set and the person
 * presses "Show facilities". The first open count then shows without scrolling. A tap opens it again.
 * Set this to false to keep the box open on phones the whole time.
 */
export const FOLD_FILTERS_ON_PHONES: boolean = true;

const ALL_SORTS = ['status', 'fair', 'distance', 'open', 'recent'] as const;
export type Sort = (typeof ALL_SORTS)[number];
/** The orders offered under Sort. */
export const SORTS: readonly Sort[] = ALL_SORTS.filter((sort) => FAIR_ORDER || sort !== 'fair');
/** The order the board starts in: open first, then the most recently updated. */
export const DEFAULT_SORT: Sort = 'status';

export interface Filters {
  /** Any of these. A client can qualify for more than one, such as residential and shelter. */
  types: BedType[];
  sex: Sex | null;
  levels: LevelCode[];
  facilities: string[];
  openNow: boolean;
  age: AgeGroup | null;
  payer: PayerChoice | null;
  pops: Population[];
  moud: Moud | null;
  language: 'Spanish' | 'Sign language' | null;
  transport: boolean;
  justice: Justice[];
  outside: Outside;
}

export const NO_FILTERS: Filters = {
  types: [],
  sex: null,
  levels: [],
  facilities: [],
  openNow: false,
  age: null,
  payer: null,
  pops: [],
  moud: null,
  language: null,
  transport: false,
  justice: [],
  outside: 'beds',
};

export const OPTIONS = {
  sex: [
    ['m', 'Male'],
    ['f', 'Female'],
  ] as [Sex, string][],
  age: [
    ['adults', 'Adult'],
    ['adolescents', 'Adolescent'],
  ] as [AgeGroup, string][],
  payer: [
    ['medicaid', 'Medicaid (HealthChoices)'],
    ['medicare', 'Medicare'],
    ['private', 'Private insurance'],
    ['county', 'Uninsured or county-funded'],
    ['va', 'VA or TRICARE'],
  ] as [PayerChoice, string][],
  pops: [
    ['pregnant', 'Pregnant or postpartum'],
    ['parenting', 'Bringing children'],
    ['veterans', 'Veteran'],
    ['lgbtq', 'LGBTQ+'],
    ['cooccurring', 'Co-occurring mental health'],
  ] as [Population, string][],
  moud: [
    ['methadone', 'Methadone'],
    ['buprenorphine', 'Buprenorphine'],
    ['naltrexone', 'Naltrexone'],
  ] as [Moud, string][],
  language: [
    ['Spanish', 'Spanish'],
    ['Sign language', 'Sign language'],
  ] as ['Spanish' | 'Sign language', string][],
  justice: [
    ['court', 'Court order'],
    ['probation', 'Probation or parole'],
    ['pending', 'Pending charges'],
    ['arson', 'Arson history'],
    ['sexual', 'Sexual offense history'],
    ['violent', 'Violent offense history'],
  ] as [Justice, string][],
  outside: [
    ['beds', 'Residential and detox only'],
    ['all', 'All levels'],
    ['hide', 'Hide'],
  ] as [Outside, string][],
};

/** Clinical matches: "maybe" names what nobody has confirmed, so missing data never hides a program. */
export interface Match {
  verdict: 'yes' | 'maybe' | 'no';
  unknown: string[];
}
const NO: Match = { verdict: 'no', unknown: [] };

export function matchProgram(f: Facility, p: Program, q: Filters): Match {
  const level = LEVEL[p.level];
  // Someone who picked a facility by name wants to see it, wherever it is.
  if (f.outOfCounty && !q.facilities.includes(f.id)) {
    if (
      q.outside === 'hide' ||
      (q.outside === 'beds' && level.type !== 'residential' && level.type !== 'detox')
    )
      return NO;
  }
  if (q.types.length && !q.types.includes(level.type)) return NO;
  if (q.levels.length && !q.levels.includes(p.level)) return NO;
  const unknown: string[] = [];

  if (q.sex) {
    if (!p.sex) unknown.push('sex');
    else if (!p.sex.includes(q.sex)) return NO;
  }
  if (q.age) {
    if (!p.ages.length) unknown.push('age');
    else if (!p.ages.includes(q.age)) return NO;
  }
  if (q.payer && !p.payers.includes(q.payer)) {
    // Medicare is under-reported in every source, so a missing Medicare flag never rules a program out.
    if (p.payersComplete && q.payer !== 'medicare') return NO;
    unknown.push('insurance');
  }
  for (const pop of q.pops) {
    if (p.pops.includes(pop)) continue;
    if (pop === 'pregnant' && p.sex && !p.sex.includes('f')) return NO;
    unknown.push(
      OPTIONS.pops
        .find(([v]) => v === pop)![1]
        .toLowerCase()
        .replace('lgbtq', 'LGBTQ'),
    );
  }
  if (q.moud && !p.moud.includes(q.moud)) {
    if (p.moud.length) return NO;
    unknown.push(q.moud);
  }
  if (q.language && !f.languages.includes(q.language))
    unknown.push(q.language === 'Spanish' ? 'Spanish' : 'sign language');
  if (q.transport && !f.transport) unknown.push('transport');
  for (const j of q.justice) {
    if (j === 'court' && f.courtOrdered) continue;
    unknown.push(OPTIONS.justice.find(([v]) => v === j)![1].toLowerCase());
  }
  return { verdict: unknown.length ? 'maybe' : 'yes', unknown };
}

export const matchFacility = (f: Facility, q: Filters) =>
  !q.facilities.length || q.facilities.includes(f.id);

export const moreCount = (q: Filters) =>
  [q.age, q.payer, q.moud, q.language].filter(Boolean).length +
  q.pops.length +
  q.justice.length +
  Number(q.transport) +
  Number(q.outside !== 'beds');

// Filters live in the page address, so a search can be bookmarked or sent to a colleague.
const oneOf = <T extends string>(v: string | null, allowed: readonly T[]): T | null =>
  allowed.includes(v as T) ? (v as T) : null;
const many = <T extends string>(v: string | null, allowed: readonly T[]): T[] =>
  v ? v.split(',').filter((x): x is T => allowed.includes(x as T)) : [];
const values = <T extends string>(opts: [T, string][]) => opts.map(([v]) => v);

export function readFilters(s: URLSearchParams): Filters {
  return {
    types: many(
      s.get('type'),
      BED_TYPES.map((t) => t.value),
    ),
    sex: oneOf(s.get('sex'), values(OPTIONS.sex)),
    levels: many(
      s.get('level'),
      LEVELS.map((l) => l.code),
    ),
    facilities: s.get('facility')?.split(',').filter(Boolean) ?? [],
    openNow: s.get('open') === '1',
    age: oneOf(s.get('age'), values(OPTIONS.age)),
    payer: oneOf(s.get('pay'), values(OPTIONS.payer)),
    pops: many(s.get('pop'), values(OPTIONS.pops)),
    moud: oneOf(s.get('moud'), values(OPTIONS.moud)),
    language: oneOf(s.get('lang'), values(OPTIONS.language)),
    transport: s.get('transport') === '1',
    justice: many(s.get('justice'), values(OPTIONS.justice)),
    outside: oneOf(s.get('outside'), values(OPTIONS.outside)) ?? 'beds',
  };
}

export function writeFilters(s: URLSearchParams, q: Filters): URLSearchParams {
  const out = new URLSearchParams(s);
  const put = (k: string, v: string | null | false) => (v ? out.set(k, v) : out.delete(k));
  put('type', q.types.join(','));
  put('sex', q.sex);
  put('level', q.levels.join(','));
  put('facility', q.facilities.join(','));
  put('open', q.openNow && '1');
  put('age', q.age);
  put('pay', q.payer);
  put('pop', q.pops.join(','));
  put('moud', q.moud);
  put('lang', q.language);
  put('transport', q.transport && '1');
  put('justice', q.justice.join(','));
  put('outside', q.outside !== 'beds' && q.outside);
  return out;
}

/** Where a filter's own control is: in the open in the filter box, inside a dropdown, or behind "More filters". */
export type ChipPlace = 'box' | 'dropdown' | 'more';

export interface Chip {
  key: string;
  label: string;
  place: ChipPlace;
  without: Filters;
}

/**
 * The filters that are on but can't be seen. Only these get a removable tag under the filter box,
 * so nothing is shown twice: a filled-in button already says its filter is on.
 * A dropdown's button only shows how many are picked, so each of its picks gets a tag.
 */
export const outOfSight = (all: Chip[], moreOpen: boolean): Chip[] =>
  all.filter((chip) => chip.place === 'dropdown' || (chip.place === 'more' && !moreOpen));

export function chips(q: Filters, facilityName: (id: string) => string): Chip[] {
  const out: Chip[] = [];
  let place: ChipPlace = 'box';
  const add = (key: string, label: string, change: Partial<Filters>) =>
    out.push({ key, label, place, without: { ...q, ...change } });
  const label = <T extends string>(opts: [T, string][], v: T) =>
    opts.find(([x]) => x === v)?.[1] ?? v;
  for (const v of q.types)
    add(`type-${v}`, BED_TYPES.find((t) => t.value === v)!.label, {
      types: q.types.filter((x) => x !== v),
    });
  if (q.sex) add('sex', label(OPTIONS.sex, q.sex), { sex: null });
  if (q.openNow) add('open', 'Open now', { openNow: false });
  place = 'dropdown';
  for (const l of q.levels)
    add(l, [LEVEL[l].asam, LEVEL[l].name].filter(Boolean).join(' '), {
      levels: q.levels.filter((x) => x !== l),
    });
  for (const f of q.facilities)
    add(f, facilityName(f), { facilities: q.facilities.filter((x) => x !== f) });
  place = 'more';
  if (q.age) add('age', label(OPTIONS.age, q.age), { age: null });
  if (q.payer) add('payer', label(OPTIONS.payer, q.payer), { payer: null });
  for (const v of q.pops) add(v, label(OPTIONS.pops, v), { pops: q.pops.filter((x) => x !== v) });
  if (q.moud) add('moud', label(OPTIONS.moud, q.moud), { moud: null });
  if (q.language) add('language', label(OPTIONS.language, q.language), { language: null });
  if (q.transport) add('transport', 'Transport offered', { transport: false });
  for (const v of q.justice)
    add(v, label(OPTIONS.justice, v), { justice: q.justice.filter((x) => x !== v) });
  if (q.outside !== 'beds')
    add('outside', q.outside === 'hide' ? 'In county only' : 'All out-of-county levels', {
      outside: 'beds',
    });
  return out;
}
