import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { addressOf, travelNote } from '../../lib/facility';
import { mapsLink } from '../../lib/format';
import { milesLabel } from '../../lib/geo';
import type { Result } from '../../lib/search';

interface Props {
  result: Result;
  back: string;
  /** The facility's total, when it belongs right under the name (phones). */
  total?: ReactNode;
}

/** The left of a card's top row: facility name, provider, address, distance, and anything to ask about. */
export function CardIdentity({ result, back, total }: Props) {
  const { facility: f, rows, possible, distance } = result;
  const address = addressOf(f);
  return (
    <div className="card-identity">
      <h2>
        <Link to={`/facility/${f.id}`} state={{ back }}>
          {f.name}
        </Link>
        {f.outOfCounty && <span className="tag">Out of county</span>}
      </h2>
      {total}
      <p className="where">
        {f.org !== f.name && <span className="org">{f.org} · </span>}
        {f.street ? (
          <a
            href={mapsLink(address)}
            target="_blank"
            rel="noreferrer"
            aria-label={`${address}, map, opens in a new tab`}
          >
            {address}
          </a>
        ) : (
          address || 'Address not listed'
        )}
        {distance != null && (
          <b>
            {' '}
            · {f.approx && 'about '}
            {milesLabel(distance)}
          </b>
        )}
      </p>
      {f.outOfCounty && <p className="where">{travelNote(f, rows, distance)}</p>}
      {possible.length > 0 && (
        <p className="tag maybe">Possible match: ask about {possible.join(', ')}</p>
      )}
    </div>
  );
}
