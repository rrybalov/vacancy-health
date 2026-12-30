import type { Facility } from '../../data/types';
import { website } from '../../lib/format';
import './NameLinks.css';

/**
 * Small icon links beside a facility's name: its website, and its email when there is one.
 * Every card has the same icons, so each one's spoken name ends with the facility (WCAG 2.4.4).
 */
export function NameLinks({ facility: f }: { facility: Facility }) {
  return (
    <>
      {f.website && (
        <a
          className="name-link"
          href={website(f.website)}
          target="_blank"
          rel="noreferrer"
          title="Website"
          aria-label={`Website, ${f.name}, opens in a new tab`}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <circle cx="10" cy="10" r="7.6" />
            <path d="M2.4 10h15.2M10 2.4c4.4 4.3 4.4 10.9 0 15.2M10 2.4c-4.4 4.3-4.4 10.9 0 15.2" />
          </svg>
        </a>
      )}
      {f.email && (
        <a
          className="name-link"
          href={`mailto:${f.email}`}
          title="Email"
          aria-label={`Email, ${f.name}`}
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <rect x="2.4" y="4.4" width="15.2" height="11.2" rx="2" />
            <path d="m3 5.6 7 5.4 7-5.4" />
          </svg>
        </a>
      )}
    </>
  );
}
