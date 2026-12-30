import { useState } from 'react';
import { Link } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { usePageTitle } from '../../app/usePageTitle';
import { Info } from '../../ui/Info';
import { PageTitle } from '../../ui/PageTitle';
import { PillChoice } from '../../ui/PillChoice';
import { ReferralRow } from './ReferralRow';
import { SearchTime } from './SearchTime';
import './ReferralsPage.css';

type Who = 'team' | 'mine';

/**
 * Every referral logged by the person's organization, newest first, so a shift can pick up where the
 * last one stopped. Anyone there marks how each one ended, by hand, or cancels it.
 */
export function ReferralsPage() {
  const { board } = useBoard();
  const { team } = board.viewer;
  usePageTitle('Referrals');
  const [who, setWho] = useState<Who>('team');
  // The referral whose outcome choices are open. Only one opens at a time.
  const [marking, setMarking] = useState<string | null>(null);

  const mine = board.referrals.filter((r) => r.mine);
  const shown = who === 'mine' ? mine : board.referrals;

  return (
    <>
      <PageTitle
        info={
          <Info label="About this list">
            Every referral someone at {team} logged by hand. Nothing is sent to the program, and
            nothing about a client is kept. Anyone at {team} can mark the outcome once it’s known.
            Admitted keeps the space taken. A no-show, a decline or a cancel gives it back, unless
            the program said it’s full. Undo reopens the referral.
          </Info>
        }
      >
        Referrals
      </PageTitle>
      <div className="referrals-bar">
        <PillChoice
          legend="Logged by"
          options={[
            ['team', `Everyone at ${team} (${board.referrals.length})`],
            ['mine', `Me (${mine.length})`],
          ]}
          value={who}
          onChange={(next) => setWho(next ?? 'team')}
        />
        <SearchTime referrals={shown} />
      </div>
      {shown.length === 0 && (
        <p className="empty">
          {who === 'mine' && board.referrals.length > 0
            ? 'You haven’t logged a referral yet. '
            : 'No referrals yet. '}
          Use Log referral on a facility on <Link to="/">the board</Link>.
        </p>
      )}
      {shown.length > 0 && (
        <ul className="table">
          {shown.map((referral) => (
            <ReferralRow
              key={referral.id}
              referral={referral}
              marking={marking === referral.id}
              onMarking={(open) => setMarking(open ? referral.id : null)}
            />
          ))}
        </ul>
      )}
    </>
  );
}
