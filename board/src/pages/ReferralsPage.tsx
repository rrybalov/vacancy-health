import { useState } from 'react';
import { Link } from 'react-router';
import { useBoard } from '../App';
import { DeclineChoices } from '../components/LogActions';
import { Info } from '../components/Info';
import { source } from '../config';
import { LEVEL } from '../data/levels';
import { ago, exactTime } from '../lib/format';

const STATE = { logged: 'Logged', cancelled: 'Cancelled', declined: 'Declined' };

export function ReferralsPage() {
  const { board, now, act } = useBoard();
  const [declining, setDeclining] = useState<string | null>(null);

  return (
    <>
      <h1 className="title">My referrals <Info label="About this list">Referrals you logged by hand. Nothing is sent to the program, and nothing about a client is kept. Cancelling or declining gives the space back, unless the program said it’s full.</Info></h1>
      {board.referrals.length === 0 && <p className="empty">No referrals yet. Use Log referral on a facility on <Link to="/">the board</Link>.</p>}
      {board.referrals.length > 0 && (
        <ul className="table">
          {board.referrals.map((r) => {
            const f = board.facilities.find((x) => x.programs.some((p) => p.id === r.programId))!;
            const level = LEVEL[f.programs.find((p) => p.id === r.programId)!.level];
            return (
              <li key={r.id}>
                <div className="tr">
                  <Link to={`/facility/${f.id}`}><b>{f.name}</b></Link>
                  <span>{level.name}{r.space && `, ${r.space.toLowerCase()}`}</span>
                  <span className="where" title={exactTime(r.at)}>{ago(r.at, now)}</span>
                  <span>{STATE[r.state]}</span>
                  <span className="actions">
                    {r.state === 'logged' && <>
                      <button type="button" className="link" aria-expanded={declining === r.id} onClick={() => setDeclining(declining === r.id ? null : r.id)}>Log decline</button>
                      <button type="button" className="link" onClick={() => act(source.cancelReferral(r.id), `Referral cancelled: ${f.name}.`)}>Cancel referral</button>
                    </>}
                  </span>
                </div>
                {declining === r.id && r.state === 'logged' && (
                  <div className="log"><DeclineChoices onPick={(reason, rule) => act(source.logDecline({ programId: r.programId, space: r.space, reason, rule, referralId: r.id }), `Decline logged: ${f.name}.`).then(() => setDeclining(null))} /></div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
