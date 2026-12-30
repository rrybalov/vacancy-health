import type { Referral } from '../../data/types';
import { duration } from '../../lib/format';
import { typicalSearch } from '../../lib/referrals';
import { Info } from '../../ui/Info';
import './SearchTime.css';

/** How long a search usually takes, for the referrals on screen. The full report belongs to the Admin. */
export function SearchTime({ referrals }: { referrals: Referral[] }) {
  const typical = typicalSearch(referrals);
  if (!typical) return null;
  return (
    <p className="search-time">
      Typical search time <b>{duration(typical.ms)}</b>
      <Info label="About search time">
        The time from the first thing a person does on the board to the moment they log the
        referral. A break of 30 minutes starts a new search. This is the middle value for the{' '}
        {typical.count} timed {typical.count === 1 ? 'referral' : 'referrals'} in this list, leaving
        out cancelled ones. Nothing about a client is recorded.
      </Info>
    </p>
  );
}
