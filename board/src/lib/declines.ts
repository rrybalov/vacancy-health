import type { DeclineReason } from '../data/types';

/** Reasons describe the program, never the client. */
export const DECLINE_REASONS: [DeclineReason, string][] = [
  ['full', 'Full, count updated'],
  ['client', 'Doesn’t accept this type of client'],
  ['insurance', 'Doesn’t accept this insurance or funding'],
  ['unreachable', 'Couldn’t reach the program'],
  ['other', 'Other'],
];
export const DECLINE_RULES = [
  'Age',
  'Sex',
  'Population',
  'Medication',
  'Medical needs',
  'Mental health needs',
  'Legal history',
];
