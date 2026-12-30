import { useState } from 'react';
import type { DeclineReason, Outcome } from '../../data/types';
import { OUTCOMES } from '../../lib/referrals';
import { Choices } from '../../ui/Choices';
import { DeclineChoices } from '../logging/DeclineChoices';

interface Props {
  onOutcome: (outcome: Outcome) => void;
  onDecline: (reason: DeclineReason, rule: string | null) => void;
}

/**
 * How a referral ended, marked by hand: one tap, or two for a decline, which asks why.
 * Fixed choices only, so nothing about the client can be typed or kept.
 */
export function OutcomeChoices({ onOutcome, onDecline }: Props) {
  const [declined, setDeclined] = useState(false);

  if (declined) return <DeclineChoices onPick={onDecline} takeFocus />;
  return (
    <Choices legend="What happened?">
      {OUTCOMES.map(([outcome, label]) => (
        <button key={outcome} type="button" className="control" onClick={() => onOutcome(outcome)}>
          {label}
        </button>
      ))}
      <button type="button" className="control" onClick={() => setDeclined(true)}>
        Program declined
      </button>
    </Choices>
  );
}
