import { useState } from 'react';
import { Link } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { Info } from '../../ui/Info';
import { ReferralRow } from './ReferralRow';

/** The referrals this person logged, newest first. Each can be cancelled, or marked declined with a reason. */
export function ReferralsPage() {
  const { board } = useBoard();
  // The referral whose decline choices are open. Only one opens at a time.
  const [declining, setDeclining] = useState<string | null>(null);

  return (
    <>
      <h1 className="page-title">
        My referrals{' '}
        <Info label="About this list">
          Referrals you logged by hand. Nothing is sent to the program, and nothing about a client
          is kept. Cancelling or declining gives the space back, unless the program said it’s full.
        </Info>
      </h1>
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
              declining={declining === referral.id}
              onDeclining={(open) => setDeclining(open ? referral.id : null)}
            />
          ))}
        </ul>
      )}
    </>
  );
}
