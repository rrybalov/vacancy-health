import { county } from '../../config';
import type { Facility } from '../../data/types';
import { addressOf, referralSteps } from '../../lib/facility';
import { mapsLink, tel, website } from '../../lib/format';
import type { Row } from '../../lib/search';
import { Detail } from '../../ui/Detail';
import { LogActions } from '../logging/LogActions';

/** How to reach the facility, the buttons that log what it said, and its practical details. */
export function ContactCard({ facility: f, rows }: { facility: Facility; rows: Row[] }) {
  const address = addressOf(f, true);
  return (
    <section className="contact-card">
      <h2>Contact and log</h2>
      {f.phone && (
        <a className="button" href={tel(f.phone)}>
          Call {f.phoneLabel ? `${f.phoneLabel} ` : ''}
          {f.phone}
        </a>
      )}
      {f.website && (
        <a href={website(f.website)} target="_blank" rel="noreferrer">
          Open the website <span className="sr">in a new tab</span>
        </a>
      )}
      <LogActions name={f.name} rows={rows} sex={null} />
      {f.kind === 'shelter' && (
        <p>
          For families, or to check shelter vacancies, call Allegheny Link at{' '}
          <a href={tel(county.linkPhone)}>{county.linkPhone}</a>.
        </p>
      )}
      <dl>
        <Detail label="Address">
          {f.street ? (
            <a href={mapsLink(address)} target="_blank" rel="noreferrer">
              {address} <span className="sr">(map, opens in a new tab)</span>
            </a>
          ) : (
            'Not listed'
          )}
        </Detail>
        <Detail label="Referral">{referralSteps(f)}</Detail>
        <Detail label="Email">{f.email && <a href={`mailto:${f.email}`}>{f.email}</a>}</Detail>
        <Detail label="Hours">{f.hours}</Detail>
        <Detail label="Transport">{f.transport && 'Offers help with transport'}</Detail>
        <Detail label="Languages">
          {f.languages.length > 0 && ['English', ...f.languages].join(', ')}
        </Detail>
      </dl>
    </section>
  );
}
