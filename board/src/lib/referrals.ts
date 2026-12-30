import type { Outcome, Referral, ReferralState } from '../data/types';
import type { Row } from './search';

/** What My referrals calls each state. */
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

/** Referrals still waiting since the program's last update. Its next update starts the number over. */
export const referredTo = (referrals: Referral[], { program, availability }: Row) =>
  referrals.filter(
    (r) =>
      r.programId === program.id &&
      r.state === 'logged' &&
      r.basis === (availability?.updatedAt ?? null),
  ).length;
