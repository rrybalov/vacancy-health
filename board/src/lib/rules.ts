import type { Facility, Payer, Program } from '../data/types';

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
