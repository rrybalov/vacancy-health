import { LEVEL } from '../data/levels';
import type { Facility, Payer, Program } from '../data/types';
import { OPTIONS } from './filters';

const PAYER: [Payer, string][] = [['medicaid', 'Medicaid'], ['medicare', 'Medicare'], ['private', 'private'], ['county', 'county-funded'], ['selfpay', 'self-pay'], ['va', 'VA or TRICARE']];

/** The short "who they take" line on a card. Anything nobody confirmed is said, not skipped. */
export function takes(f: Facility, programs: Program[]): string {
  const sexes = new Set(programs.flatMap((p) => p.sex ?? []));
  const ages = new Set(programs.flatMap((p) => p.ages));
  const payers = new Set(programs.flatMap((p) => p.payers));
  const who = f.note
    ?? [
      sexes.size === 2 ? 'Men and women' : sexes.has('m') ? 'Men' : sexes.has('f') ? 'Women' : 'Sex not confirmed',
      ages.has('adolescents') ? (ages.has('adults') ? 'adults and adolescents' : 'adolescents') : 'adults',
    ].join(', ');
  if (f.kind === 'shelter') return [who, f.access].filter(Boolean).join('. ').replace(/([^.])$/, '$1.');
  const pay = PAYER.filter(([v]) => payers.has(v)).map(([, l]) => l).join(', ');
  return `${who}. ${pay ? `Takes ${pay}.` : 'Insurance not confirmed.'}`;
}

/** When the public provider directory was read. Programs will confirm their own fields once the back end is live. */
const LISTED = 'Listed Dec 16, 2026';
export interface Rule { label: string; value: string | null; confirmed: string | null }

const words = <T extends string>(opts: [T, string][], have: string[]) => opts.filter(([v]) => have.includes(v)).map(([, l]) => l).join(', ') || null;

/** Every admission field the PRD asks for. null means nobody has confirmed it. */
export function admissionRules(f: Facility, p: Program): Rule[] {
  const type = LEVEL[p.level].type;
  const shelter = type === 'shelter';
  const family = shelter || (p.sex?.length === 1 && p.sex[0] === 'f');
  const rows: [string, string | null, boolean?][] = [
    ['Ages', p.ages.map((a) => (a === 'adults' ? 'Adults' : 'Adolescents')).join(' and ') || null],
    ['Gender', p.sex && (p.sex.length === 2 ? 'Men and women' : p.sex[0] === 'm' ? 'Men only' : 'Women only')],
    ['Populations served', words(OPTIONS.pops, p.pops)],
    ['Populations not accepted', null],
    ['Insurance and payment', words([...OPTIONS.payer, ['selfpay', 'Self-pay']], p.payers), !shelter],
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
    ['Probation or parole', p.pops.includes('justice') ? 'Works with justice-involved clients, confirm details' : null],
    ['Pending charges', null],
    ['Offense history not accepted', null],
    ['Ask about', p.how],
  ];
  return rows.filter(([, , show]) => show !== false).map(([label, value]) => ({ label, value, confirmed: value && LISTED }));
}
