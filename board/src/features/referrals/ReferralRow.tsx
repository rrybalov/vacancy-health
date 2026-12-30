import { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { source } from '../../config';
import { LEVEL } from '../../data/levels';
import type { DeclineReason, Outcome, Referral } from '../../data/types';
import { DECLINE_REASONS } from '../../lib/declines';
import { findProgram } from '../../lib/facility';
import { ago, exactTime } from '../../lib/format';
import { STATE_LABEL } from '../../lib/referrals';
import { LogPanel } from '../logging/LogPanel';
import { OutcomeChoices } from './OutcomeChoices';
import './ReferralRow.css';

interface Props {
  referral: Referral;
  /** Its outcome choices are open. */
  marking: boolean;
  onMarking: (open: boolean) => void;
}

/**
 * One logged referral: where, which program and space, when, who logged it, and how it ended.
 * While it has no outcome, anyone at the organization can mark one or cancel it. After that, Undo reopens it.
 */
export function ReferralRow({ referral, marking, onMarking }: Props) {
  const { board, now, act } = useBoard();
  const { facility, program } = findProgram(board, referral.programId)!;
  const waiting = referral.state === 'logged';
  const reason = DECLINE_REASONS.find(([value]) => value === referral.declineReason)?.[1];
  const panelId = useId();

  // Marking an outcome swaps this row's buttons, so the keyboard is put on the one that replaces them.
  const row = useRef<HTMLLIElement>(null);
  const keepPlace = useRef(false);
  useEffect(() => {
    if (keepPlace.current) row.current?.querySelector<HTMLElement>('.actions button')?.focus();
    keepPlace.current = false;
  }, [referral.state]);

  const save = (change: ReturnType<typeof source.cancelReferral>, done: string) => {
    keepPlace.current = true;
    return act(change, `${done}: ${facility.name}.`).then(() => onMarking(false));
  };
  const cancel = () => save(source.cancelReferral(referral.id), 'Referral cancelled');
  const mark = (outcome: Outcome) =>
    save(
      source.markOutcome({ referralId: referral.id, outcome }),
      `Marked ${STATE_LABEL[outcome].toLowerCase()}`,
    );
  const decline = (declineReason: DeclineReason, rule: string | null) =>
    save(
      source.logDecline({
        programId: referral.programId,
        space: referral.space,
        reason: declineReason,
        rule,
        referralId: referral.id,
      }),
      'Marked declined',
    );
  const undo = () => save(source.reopenReferral(referral.id), 'Outcome removed');

  return (
    <li ref={row}>
      <div className="table-row referral">
        <Link to={`/facility/${facility.id}`}>
          <b>{facility.name}</b>
        </Link>
        <span>
          {LEVEL[program.level].name}
          {referral.space && `, ${referral.space.toLowerCase()}`}
        </span>
        <span className="where" title={exactTime(referral.at)}>
          Logged {ago(referral.at, now)} by {referral.mine ? 'you' : referral.by}
        </span>
        <span className="outcome">
          <span className={`pill ${referral.state}`}>{STATE_LABEL[referral.state]}</span>
          {reason && <small>{reason}</small>}
        </span>
        <span className="actions">
          {waiting ? (
            <>
              <button
                type="button"
                className="link"
                aria-expanded={marking}
                aria-controls={marking ? panelId : undefined}
                onClick={() => onMarking(!marking)}
              >
                Mark outcome
              </button>
              <button type="button" className="link" onClick={cancel}>
                Cancel referral
              </button>
            </>
          ) : (
            <button type="button" className="link" onClick={undo}>
              Undo
            </button>
          )}
        </span>
      </div>
      {marking && waiting && (
        <LogPanel id={panelId}>
          <OutcomeChoices onOutcome={mark} onDecline={decline} />
        </LogPanel>
      )}
    </li>
  );
}
