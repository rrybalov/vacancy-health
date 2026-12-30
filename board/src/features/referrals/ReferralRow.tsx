import { Link } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { source } from '../../config';
import { LEVEL } from '../../data/levels';
import type { DeclineReason, Referral } from '../../data/types';
import { findProgram } from '../../lib/facility';
import { ago, exactTime } from '../../lib/format';
import { DeclineChoices } from '../logging/DeclineChoices';
import { LogPanel } from '../logging/LogPanel';
import './ReferralRow.css';

const STATE_LABEL = { logged: 'Logged', cancelled: 'Cancelled', declined: 'Declined' };

interface Props {
  referral: Referral;
  /** Its decline choices are open. */
  declining: boolean;
  onDeclining: (open: boolean) => void;
}

/** One logged referral: where, which program and space, when, and its state. Only an open one can be changed. */
export function ReferralRow({ referral, declining, onDeclining }: Props) {
  const { board, now, act } = useBoard();
  const { facility, program } = findProgram(board, referral.programId)!;
  const stillOpen = referral.state === 'logged';

  const cancel = () =>
    act(source.cancelReferral(referral.id), `Referral cancelled: ${facility.name}.`);
  const decline = (reason: DeclineReason, rule: string | null) =>
    act(
      source.logDecline({
        programId: referral.programId,
        space: referral.space,
        reason,
        rule,
        referralId: referral.id,
      }),
      `Decline logged: ${facility.name}.`,
    ).then(() => onDeclining(false));

  return (
    <li>
      <div className="table-row">
        <Link to={`/facility/${facility.id}`}>
          <b>{facility.name}</b>
        </Link>
        <span>
          {LEVEL[program.level].name}
          {referral.space && `, ${referral.space.toLowerCase()}`}
        </span>
        <span className="where" title={exactTime(referral.at)}>
          {ago(referral.at, now)}
        </span>
        <span>{STATE_LABEL[referral.state]}</span>
        <span className="actions">
          {stillOpen && (
            <>
              <button
                type="button"
                className="link"
                aria-expanded={declining}
                onClick={() => onDeclining(!declining)}
              >
                Log decline
              </button>
              <button type="button" className="link" onClick={cancel}>
                Cancel referral
              </button>
            </>
          )}
        </span>
      </div>
      {declining && stillOpen && (
        <LogPanel>
          <DeclineChoices onPick={decline} />
        </LogPanel>
      )}
    </li>
  );
}
