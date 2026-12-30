import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { addressOf, travelNote } from '../../lib/facility';
import { mapsLink } from '../../lib/format';
import { milesLabel } from '../../lib/geo';
import type { Result } from '../../lib/search';
import { NameLinks } from './NameLinks';

interface Props {
  result: Result;
  back: string;
  /** The facility's total. */
  total: ReactNode;
  /** Phones: the total goes right under the name, ahead of the address. */
  totalFirst: boolean;
}

/** A map pin, so the address reads as where this facility is. */
const Pin = () => (
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d="M10 18s6-5.2 6-9.8A6 6 0 0 0 4 8.2C4 12.8 10 18 10 18Z" />
    <circle cx="10" cy="8.2" r="2.1" />
  </svg>
);

/**
 * The left of a card's top row: the facility's name with its website, its own address and distance,
 * then the provider that runs it, the facility's total, and anything to ask about.
 */
export function CardIdentity({ result, back, total, totalFirst }: Props) {
  const { facility: f, rows, possible, distance } = result;
  const address = addressOf(f);
  return (
    <div className="card-identity">
      <div className="card-name">
        <div>
          <h2>
            <Link to={`/facility/${f.id}`} state={{ back }}>
              {f.name}
            </Link>
          </h2>
          <NameLinks facility={f} />
        </div>
        {f.outOfCounty && <span className="tag">Out of county</span>}
      </div>
      {totalFirst && total}
      <div className="card-place">
        <p className="where card-address">
          <Pin />
          <span>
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
          </span>
        </p>
        {f.org !== f.name && <p className="where">Provider: {f.org}</p>}
      </div>
      {f.outOfCounty && <p className="where">{travelNote(f, rows, distance)}</p>}
      {possible.length > 0 && (
        <p className="tag maybe">Possible match: ask about {possible.join(', ')}</p>
      )}
      {!totalFirst && total}
    </div>
  );
}
