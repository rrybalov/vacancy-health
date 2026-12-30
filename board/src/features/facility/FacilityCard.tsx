import { memo, type MouseEvent } from 'react';
import { useNavigate } from 'react-router';
import type { Referral, Sex } from '../../data/types';
import type { Result } from '../../lib/search';
import { LogActions } from '../logging/LogActions';
import { CardIdentity } from './CardIdentity';
import { CardPrograms } from './CardPrograms';
import { ContactLinks } from './ContactLinks';
import { WhoTheyTake } from './WhoTheyTake';
import './FacilityCard.css';

interface Props {
  result: Result;
  now: number;
  /** The sex being searched for, so counts for the other sex are left out. */
  sex: Sex | null;
  referrals: Referral[];
  /** Picked on the map. */
  selected?: boolean;
  /** The board's current search, so the facility page can lead back to it. */
  back: string;
}

/** Clicks on these do their own thing, so they don't also open the facility page. */
const OWN_CLICK = 'a, button, input, select, label, .log-panel, .admission-rules';

/**
 * One facility on the board.
 * Top: name and address on the left, contact and logging on the right.
 * Middle: every program with its open counts. Last: who they take, in a quieter box.
 */
export const FacilityCard = memo(function FacilityCard({
  result,
  now,
  sex,
  referrals,
  selected,
  back,
}: Props) {
  const { facility, rows, others } = result;
  const navigate = useNavigate();

  // The whole card opens the facility page. The name is the real link, for keyboards and screen readers.
  const openPage = (e: MouseEvent) => {
    const selectingText = Boolean(getSelection()?.toString());
    if ((e.target as Element).closest(OWN_CLICK) || selectingText) return;
    navigate(`/facility/${facility.id}`, { state: { back } });
  };

  return (
    <article
      className={`card ${result.status}${selected ? ' selected' : ''}`}
      id={`card-${facility.id}`}
      onClick={openPage}
    >
      <header className="card-head">
        <CardIdentity result={result} back={back} />
        <LogActions name={facility.name} rows={[...rows, ...others]} sex={sex}>
          <ContactLinks facility={facility} />
        </LogActions>
      </header>
      <CardPrograms result={result} now={now} sex={sex} referrals={referrals} />
      <WhoTheyTake facility={facility} programs={rows.map((r) => r.program)} />
    </article>
  );
});
