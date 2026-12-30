import { memo, type MouseEvent } from 'react';
import { useNavigate } from 'react-router';
import type { Referral, Sex } from '../../data/types';
import type { Result } from '../../lib/search';
import { PHONE, useMediaQuery } from '../../lib/useMediaQuery';
import { LogActions } from '../logging/LogActions';
import { CardIdentity } from './CardIdentity';
import { CardPrograms } from './CardPrograms';
import { ContactLinks } from './ContactLinks';
import { Total } from './Total';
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
 * Middle: the facility's total, then every program with its open counts. Last: who they take, in a quieter box.
 * On a phone the total moves up, right under the name, so the answer shows before the address and the buttons.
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
  const phone = useMediaQuery(PHONE);
  const total = <Total result={result} sex={sex} />;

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
        <CardIdentity result={result} back={back} total={phone && total} />
        <LogActions name={facility.name} rows={[...rows, ...others]} sex={sex}>
          <ContactLinks facility={facility} />
        </LogActions>
      </header>
      <CardPrograms
        result={result}
        now={now}
        sex={sex}
        referrals={referrals}
        total={!phone && total}
      />
      <WhoTheyTake facility={facility} programs={rows.map((r) => r.program)} />
    </article>
  );
});
