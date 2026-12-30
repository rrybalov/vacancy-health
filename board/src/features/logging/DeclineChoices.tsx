import { useState } from 'react';
import type { DeclineReason } from '../../data/types';
import { DECLINE_REASONS, DECLINE_RULES } from '../../lib/declines';
import './DeclineChoices.css';

interface Props {
  /** `rule` names which admission rule was in the way, when the reason is "doesn't accept this type of client". */
  onPick: (reason: DeclineReason, rule: string | null) => void;
}

/**
 * Why the program said no, in two taps at most. Every reason is about the program, never the client,
 * and there is nowhere to type. Used on the board and in My referrals.
 */
export function DeclineChoices({ onPick }: Props) {
  const [askingWhichRule, setAskingWhichRule] = useState(false);

  if (askingWhichRule) {
    return (
      <fieldset className="decline-reasons">
        <legend>Which rule?</legend>
        {DECLINE_RULES.map((rule) => (
          <button
            key={rule}
            type="button"
            className="control"
            onClick={() => onPick('client', rule)}
          >
            {rule}
          </button>
        ))}
      </fieldset>
    );
  }
  return (
    <fieldset className="decline-reasons">
      <legend>Why did they say no?</legend>
      {DECLINE_REASONS.map(([reason, label]) => (
        <button
          key={reason}
          type="button"
          className="control"
          onClick={() => (reason === 'client' ? setAskingWhichRule(true) : onPick(reason, null))}
        >
          {label}
        </button>
      ))}
    </fieldset>
  );
}
