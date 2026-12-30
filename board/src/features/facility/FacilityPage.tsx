import { useMemo } from 'react';
import { Link, useParams } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { usePageTitle } from '../../app/usePageTitle';
import { NO_FILTERS } from '../../lib/filters';
import { referredTo } from '../../lib/referrals';
import { facilityRows, summarize } from '../../lib/search';
import { ONE_COLUMN, useMediaQuery } from '../../lib/useMediaQuery';
import { Info } from '../../ui/Info';
import { PageTitle } from '../../ui/PageTitle';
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
 * Left column: openings (each program's admission rules start closed), who the facility takes, update history.
 * Right column: contact and logging, then a small map.
 * In one column (tablets and phones), contact comes first and the map last.
 */
export function FacilityPage() {
  const { id } = useParams();
  const { board, now } = useBoard();
  const facility = board.facilities.find((f) => f.id === id);
  usePageTitle(facility?.name ?? 'Facility not found');
  const oneColumn = useMediaQuery(ONE_COLUMN);
  // All of the facility's programs, with no filters applied.
  const result = useMemo(
    () => facility && summarize(facility, facilityRows(board, facility, now, NO_FILTERS), [], null),
    [board, facility, now],
  );

  if (!facility || !result) {
    return (
      <>
        <PageTitle>Facility not found</PageTitle>
        <p className="empty">
          This facility isn’t on the board. <Link to="/">Go to the board</Link>
        </p>
      </>
    );
  }

  return (
    <div className="facility">
      <BackToBoard />
      <header>
        <div>
          <h1>{facility.name}</h1>
          {facility.org !== facility.name && <p className="org">Provider: {facility.org}</p>}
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
          {oneColumn && <ContactCard facility={facility} rows={result.rows} />}
          <section>
            <div className="section-title">
              <h2>Openings and admission rules</h2>
              <Info label="Where these rules come from">
                Select a program’s name to see who it takes. Requires and Takes are the standard
                LOCA criteria for its level, so ask the program about its own rules. The rest comes
                from the public provider directory, with the date it was read. A rule nobody has
                confirmed says so.
              </Info>
            </div>
            <ul className="program-lines">
              {result.rows.map((row) => (
                <ProgramLine
                  key={row.program.id}
                  facility={facility}
                  row={row}
                  now={now}
                  sex={null}
                  referred={referredTo(board.referrals, row)}
                />
              ))}
            </ul>
          </section>

          <section>
            <h2>Who they take</h2>
            <WhoTheyTake facility={facility} programs={result.rows.map((r) => r.program)} />
          </section>

          <UpdateHistory facility={facility} />
          {oneColumn && <FacilityMap result={result} />}
        </div>

        {!oneColumn && (
          <aside>
            <ContactCard facility={facility} rows={result.rows} />
            <FacilityMap result={result} />
          </aside>
        )}
      </div>
    </div>
  );
}
