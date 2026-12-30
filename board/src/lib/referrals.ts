import type { Referral } from '../data/types';
import type { Row } from './search';

/** Referrals logged since the program's last update. Its next update starts the number over. */
export const referredTo = (referrals: Referral[], { program, availability }: Row) =>
  referrals.filter(
    (r) =>
      r.programId === program.id &&
      r.state === 'logged' &&
      r.basis === (availability?.updatedAt ?? null),
  ).length;
