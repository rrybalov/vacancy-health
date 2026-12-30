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

export interface Line {
  label: string | null;
  text: string;
}
export interface Admission {
  levels: string | null;
  requires: Line[];
  who: string;
  takes: Line[];
  access: string | null;
  insurance: string | null;
}

/** One line per different rule. Programs that share a rule share a line, and a rule that covers them all needs no label. */
function lines(programs: Program[], key: 'takes' | 'requires'): Line[] {
  const byText = new Map<string, string[]>();
  for (const p of programs) {
    const { short, [key]: text } = PLACEMENT[p.level];
    if (text) byText.set(text, [...(byText.get(text) ?? []), short]);
  }
  const covers = (names: string[]) => names.length === programs.length;
  return [...byText].map(([text, names]) =>
    covers(names)
      ? { label: null, text: cap(text) }
      : {
          label: cap(
            names.map((n, i) => (i && !/^(PHP|IOP)$/.test(n) ? n.toLowerCase() : n)).join(' and '),
          ),
          text,
        },
  );
}

/** Who a facility takes, spelled out. Anything nobody confirmed is said, not skipped. */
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
    requires: lines(programs, 'requires'),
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
    takes: lines(programs, 'takes'),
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
export interface Rule {
  label: string;
  value: string | null;
  confirmed: string | null;
}

const words = <T extends string>(opts: [T, string][], have: string[]) =>
  opts
    .filter(([v]) => have.includes(v))
    .map(([, l]) => l)
    .join(', ') || null;

/** Every admission field the PRD asks for. null means nobody has confirmed it. */
export function admissionRules(f: Facility, p: Program): Rule[] {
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
    ['Ask about', p.how],
  ];
  return rows
    .filter(([, , show]) => show !== false)
    .map(([label, value]) => ({ label, value, confirmed: value && LISTED }));
}
