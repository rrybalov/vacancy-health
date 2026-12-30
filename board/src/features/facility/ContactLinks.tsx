import type { Facility } from '../../data/types';
import { tel, website } from '../../lib/format';

/** Ways to reach a facility from its card. They sit beside the buttons that log what the program said. */
export function ContactLinks({ facility: f }: { facility: Facility }) {
  return (
    <>
      {f.phone && (
        <a className="call" href={tel(f.phone)}>
          <span>Call{f.phoneLabel ? ` ${f.phoneLabel}` : ''}</span> {f.phone}
        </a>
      )}
      {f.email && <a href={`mailto:${f.email}`}>Email</a>}
      {f.website && (
        <a href={website(f.website)} target="_blank" rel="noreferrer">
          Website
        </a>
      )}
    </>
  );
}
