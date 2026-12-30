import { LEVEL, PLACEMENT } from '../data/levels';
import type { Facility, Payer, Program } from '../data/types';
import { OPTIONS } from './filters';

const PAYER: [Payer, string][] = [
  ['medicaid', 'Medicaid'],
  ['medicare', 'Medicare'],
  ['private', 'private'],
  ['county', 'county-funded'],
  ['selfpay', 'self-pay'],
  ['va', 'VA or TRICARE'],
];

const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

export interface Admission {
  levels: string | null;
  who: string;
  access: string | null;
  insurance: string | null;
}

/**
 * Who a facility takes as a whole, spelled out. Anything nobody confirmed is said, not skipped.
 * What each level of care requires is per program, so it is in admissionRules() below.
 */
export function admission(f: Facility, programs: Program[]): Admission {
  const sexes = new Set(programs.flatMap((p) => p.sex ?? []));
  const ages = new Set(programs.flatMap((p) => p.ages));
  const payers = new Set(programs.flatMap((p) => p.payers));
  const shelter = f.kind === 'shelter';
  const levels = programs
    .map((p) => LEVEL[p.level])
    .filter((l) => l.asam && l.code !== 'ASSESS')
    .map((l) => l.asam);
  return {
    levels: levels.join(' · ') || null,
    who:
      f.note ??
      [
        sexes.size === 2
          ? 'Male and female'
          : sexes.has('m')
            ? 'Male only'
            : sexes.has('f')
              ? 'Female only'
              : 'Sex not confirmed',
        ages.has('adolescents')
          ? ages.has('adults')
            ? 'adults and adolescents'
            : 'adolescents'
          : 'adults',
      ].join(', '),
    access: f.access,
    insurance: shelter
      ? null
      : PAYER.filter(([v]) => payers.has(v))
          .map(([, l]) => l)
          .join(', ')
          .replace(/^./, (c) => c.toUpperCase()) || 'Not confirmed, ask',
  };
}

/** When the public provider directory was read. Programs will confirm their own fields once the back end is live. */
const LISTED = 'Listed Dec 16, 2026';
/** Requires and Takes are the standard criteria for the level, not something the program told us. */
const STANDARD = 'Standard LOCA criteria, ask about their own';
export interface Rule {
  label: string;
  /** null means nobody has confirmed it. */
  value: string | null;
  /** Where a known value comes from. */
  source: string | null;
}

const words = <T extends string>(opts: [T, string][], have: string[]) =>
  opts
    .filter(([v]) => have.includes(v))
    .map(([, l]) => l)
    .join(', ') || null;

/**
 * Who one program takes: what its level of care requires and is for, then every admission field the PRD asks for.
 */
export function admissionRules(f: Facility, p: Program): Rule[] {
  const { requires, takes } = PLACEMENT[p.level];
  const standard: Rule[] = [
    ...(requires ? [{ label: 'Requires', value: cap(requires), source: STANDARD }] : []),
    { label: 'Takes', value: cap(takes), source: STANDARD },
  ];
  const type = LEVEL[p.level].type;
  const shelter = type === 'shelter';
  const family = shelter || (p.sex?.length === 1 && p.sex[0] === 'f');
  const rows: [string, string | null, boolean?][] = [
    ['Ages', p.ages.map((a) => (a === 'adults' ? 'Adults' : 'Adolescents')).join(' and ') || null],
    [
      'Gender',
      p.sex &&
        (p.sex.length === 2 ? 'Male and female' : p.sex[0] === 'm' ? 'Male only' : 'Female only'),
    ],
    [
      'Licensed beds',
      p.capacity ? String(p.capacity) : null,
      LEVEL[p.level].unit === 'bed' && !shelter,
    ],
    ['Populations served', words(OPTIONS.pops, p.pops)],
    ['Populations not accepted', null],
    [
      'Insurance and payment',
      words([...OPTIONS.payer, ['selfpay', 'Self-pay']], p.payers),
      !shelter,
    ],
    ['LOCA', p.loca ? 'Required' : 'Not listed as required', !shelter],
    ['MOUD offered', words(OPTIONS.moud, p.moud), !shelter],
    ['MOUD accepted on admission', null, !shelter],
    ['MOUD continued on admission', null, !shelter],
    ['Co-occurring mental health', p.pops.includes('cooccurring') ? 'Accepted' : null],
    ['Medical clearance needed', null, type === 'detox'],
    ['Documents to bring', null],
    ['Transport', f.transport ? 'Offered' : null],
    ['Children can come', p.pops.includes('parenting') ? 'Yes' : null, family],
    ['Pets can come', null, family],
    ['Court orders', f.courtOrdered && type === 'outpatient' ? 'Accepted' : null],
    [
      'Probation or parole',
      p.pops.includes('justice') ? 'Works with justice-involved clients, confirm details' : null,
    ],
    ['Pending charges', null],
    ['Offense history not accepted', null],
    // What the directory says to ask the program. It isn't a rule, so it is left out when there is nothing to say.
    ['Ask about', p.how, Boolean(p.how)],
  ];
  return [
    ...standard,
    ...rows
      .filter(([, , show]) => show !== false)
      .map(([label, value]) => ({ label, value, source: value && LISTED })),
  ];
}
