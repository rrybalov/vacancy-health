import type { Outcome, Referral, ReferralState } from '../data/types';
import type { Row } from './search';

/** What the Referrals screen calls each state. */
export const STATE_LABEL: Record<ReferralState, string> = {
  logged: 'No outcome yet',
  admitted: 'Admitted',
  noshow: 'No-show',
  declined: 'Declined',
  cancelled: 'Cancelled',
};

/** The outcomes a referrer can mark in one tap. A decline asks for its reason next (see lib/declines.ts). */
export const OUTCOMES: [Outcome, string][] = [
  ['admitted', STATE_LABEL.admitted],
  ['noshow', STATE_LABEL.noshow],
];

/**
 * The middle search time of the referrals given, and how many were timed.
 * A cancelled referral was logged by mistake, so it is left out.
 */
export function typicalSearch(referrals: Referral[]): { ms: number; count: number } | null {
  const times = referrals
    .filter((r) => r.state !== 'cancelled' && r.searchMs != null)
    .map((r) => r.searchMs!)
    .sort((a, b) => a - b);
  if (!times.length) return null;
  const mid = times.length / 2;
  const ms = times.length % 2 ? times[Math.floor(mid)]! : (times[mid - 1]! + times[mid]!) / 2;
  return { ms, count: times.length };
}

/** Referrals still waiting since the program's last update. Its next update starts the number over. */
export const referredTo = (referrals: Referral[], { program, availability }: Row) =>
  referrals.filter(
    (r) =>
      r.programId === program.id &&
      r.state === 'logged' &&
      r.basis === (availability?.updatedAt ?? null),
  ).length;
