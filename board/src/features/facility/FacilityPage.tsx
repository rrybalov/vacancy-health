import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { NO_FILTERS } from '../../lib/filters';
import { referredTo } from '../../lib/referrals';
import { facilityRows, summarize } from '../../lib/search';
import { Info } from '../../ui/Info';
import { ProgramLine } from '../programs/ProgramLine';
import { BackToBoard } from './BackToBoard';
import { ContactCard } from './ContactCard';
import { FacilityMap } from './FacilityMap';
import { Total } from './Total';
import { UpdateHistory } from './UpdateHistory';
import { WhoTheyTake } from './WhoTheyTake';
import './FacilityPage.css';

/**
 * Everything about one facility.
 * Left column: openings with admission rules, who they take, update history.
 * Right column: contact and logging, then a small map. On a phone, contact comes first.
 */
export function FacilityPage() {
  const { id } = useParams();
  const { board, now } = useBoard();
  const facility = board.facilities.find((f) => f.id === id);
  // All of the facility's programs, with no filters applied.
  const result = useMemo(
    () => facility && summarize(facility, facilityRows(board, facility, now, NO_FILTERS), [], null),
    [board, facility, now],
  );

  if (!facility || !result) {
    return (
      <p className="empty">
        This facility isn’t on the board. <Link to="/">Go to the board</Link>
      </p>
    );
  }

  return (
    <div className="facility">
      <BackToBoard />
      <header>
        <div>
          <h1>{facility.name}</h1>
          {facility.org !== facility.name && <p className="org">{facility.org}</p>}
          {facility.outOfCounty && (
            <p className="tags">
              <span className="tag">Out of county</span>
            </p>
          )}
        </div>
        <Total result={result} sex={null} />
      </header>

      <div className="facility-columns">
        <div>
          <section>
            <h2>
              Openings and admission rules{' '}
              <Info label="Where these rules come from">
                Select a program to see its admission rules. They come from the public provider
                directory, with the date it was read. A rule nobody has confirmed says so.
              </Info>
            </h2>
            <ul className="program-lines">
              {result.rows.map((row, i) => (
                <ProgramLine
                  key={row.program.id}
                  facility={facility}
                  row={row}
                  now={now}
                  sex={null}
                  referred={referredTo(board.referrals, row)}
                  startOpen={i === 0}
                />
              ))}
            </ul>
          </section>

          <section>
            <h2>Who they take</h2>
            <WhoTheyTake facility={facility} programs={result.rows.map((r) => r.program)} />
            {facility.kind === 'treatment' && (
              <p className="where">
                Requires and Takes come from the standard LOCA criteria for each level. This program
                may have its own rules, so ask.
              </p>
            )}
          </section>

          <UpdateHistory facility={facility} />
        </div>

        <aside>
          <ContactCard facility={facility} rows={result.rows} />
          <FacilityMap result={result} />
        </aside>
      </div>
    </div>
  );
}
