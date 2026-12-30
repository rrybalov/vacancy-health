import { useState } from 'react';
import type { DeclineReason } from '../../data/types';
import { DECLINE_REASONS, DECLINE_RULES } from '../../lib/declines';
import { Choices } from '../../ui/Choices';

interface Props {
  /** `rule` names which admission rule was in the way, when the reason is "doesn't accept this type of client". */
  onPick: (reason: DeclineReason, rule: string | null) => void;
  /** Move the keyboard to the first reason, when this follows another question. */
  takeFocus?: boolean;
}

/**
 * Why the program said no, in two taps at most. Every reason is about the program, never the client,
 * and there is nowhere to type. Used on the board and on the Referrals screen.
 */
export function DeclineChoices({ onPick, takeFocus }: Props) {
  const [askingWhichRule, setAskingWhichRule] = useState(false);

  if (askingWhichRule) {
    return (
      <Choices legend="Which rule?" takeFocus>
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
      </Choices>
    );
  }
  return (
    <Choices legend="Why did they say no?" takeFocus={takeFocus}>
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
    </Choices>
  );
}
