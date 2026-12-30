import type { Facility } from '../../data/types';
import { tel, website } from '../../lib/format';

/**
 * Ways to reach a facility from its card. They sit beside the buttons that log what the program said.
 * Every card has the same links, so each one's spoken name ends with the facility (WCAG 2.4.4).
 */
export function ContactLinks({ facility: f }: { facility: Facility }) {
  const call = `Call${f.phoneLabel ? ` ${f.phoneLabel}` : ''}`;
  return (
    <>
      {f.phone && (
        <a className="call" href={tel(f.phone)} aria-label={`${call} ${f.phone}, ${f.name}`}>
          <span>{call}</span> {f.phone}
        </a>
      )}
      {f.email && (
        <a href={`mailto:${f.email}`} aria-label={`Email, ${f.name}`}>
          Email
        </a>
      )}
      {f.website && (
        <a
          href={website(f.website)}
          target="_blank"
          rel="noreferrer"
          aria-label={`Website, ${f.name}, opens in a new tab`}
        >
          Website
        </a>
      )}
    </>
  );
}
