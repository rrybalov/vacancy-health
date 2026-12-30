import { useState } from 'react';
import { Link } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { usePageTitle } from '../../app/usePageTitle';
import { Info } from '../../ui/Info';
import { PageTitle } from '../../ui/PageTitle';
import { ReferralRow } from './ReferralRow';

/** The referrals this person logged, newest first. They mark how each one ended, by hand, or cancel it. */
export function ReferralsPage() {
  const { board } = useBoard();
  usePageTitle('My referrals');
  // The referral whose outcome choices are open. Only one opens at a time.
  const [marking, setMarking] = useState<string | null>(null);

  return (
    <>
      <PageTitle
        info={
          <Info label="About this list">
            Referrals you logged by hand. Nothing is sent to the program, and nothing about a client
            is kept. Mark the outcome when you know it. Admitted keeps the space taken. A no-show, a
            decline or a cancel gives it back, unless the program said it’s full. Undo reopens the
            referral.
          </Info>
        }
      >
        My referrals
      </PageTitle>
      {board.referrals.length === 0 && (
        <p className="empty">
          No referrals yet. Use Log referral on a facility on <Link to="/">the board</Link>.
        </p>
      )}
      {board.referrals.length > 0 && (
        <ul className="table">
          {board.referrals.map((referral) => (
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
