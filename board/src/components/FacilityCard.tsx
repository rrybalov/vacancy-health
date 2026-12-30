import { memo, useState, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Referral, Sex } from '../data/types';
import { mapsLink, tel, website } from '../lib/format';
import { driveLabel, miles, milesLabel, PITTSBURGH } from '../lib/geo';
import type { Result } from '../lib/search';
import { takes } from '../lib/rules';
import { referredTo } from '../lib/referrals';
import { LogActions } from './LogActions';
import { ProgramLine } from './ProgramLine';
import { Total } from './Total';

const FIRST = 4;

interface Props { result: Result; now: number; sex: Sex | null; referrals: Referral[]; selected?: boolean; back: string }

export const FacilityCard = memo(function FacilityCard({ result, now, sex, referrals, selected, back }: Props) {
  const [all, setAll] = useState(false);
  const { facility: f, rows, others, possible, distance } = result;
  const shown = all ? [...rows, ...others] : rows.slice(0, FIRST);
  const hidden = rows.length + others.length - shown.length;
  const place = [f.street, f.city, f.zip].filter(Boolean).join(', ');
  const navigate = useNavigate();
  // The whole row opens the facility page. The name is the real link, for keyboards and screen readers.
  const openPage = (e: MouseEvent) => {
    if ((e.target as Element).closest('a, button, input, select, label, .log, .rules') || getSelection()?.toString()) return;
    navigate(`/facility/${f.id}`, { state: { back } });
  };
  const drive = f.outOfCounty && f.lat != null && f.lng != null
    ? distance != null ? `${driveLabel(distance)} from your location` : `${driveLabel(miles(PITTSBURGH, { lat: f.lat, lng: f.lng }))} from Pittsburgh`
    : null;
  const county = rows.some((r) => r.program.payers.includes('county'));

  return (
    <article className={`card${selected ? ' selected' : ''}`} id={`card-${f.id}`} onClick={openPage}>
      <div className="who">
        <h2>
          <Link to={`/facility/${f.id}`} state={{ back }}>{f.name}</Link>
          {' '}{f.outOfCounty && <span className="tag">Out of county</span>}
        </h2>
        {f.org !== f.name && <p className="where">{f.org}</p>}
        <p className="where">
          {distance != null && <b>{f.approx && 'About '}{milesLabel(distance)} · </b>}
          {f.street ? <a href={mapsLink(place)} target="_blank" rel="noreferrer">{place}</a> : place || 'Address not listed'}
        </p>
        {f.outOfCounty && <p className="where">{[f.city, drive].filter(Boolean).join(', ')}. {f.transport ? 'Offers transport.' : 'Ask about transport.'} {county ? 'Takes county funding.' : 'Ask about county funding.'}</p>}
        <p className="where">{takes(f, rows.map((r) => r.program))}</p>
        {possible.length > 0 && <p className="maybe">Possible match: ask about {possible.join(', ')}</p>}
      </div>
      <Total result={result} />
      <div className="spaces">
        <ul>{shown.map((r) => <ProgramLine key={r.program.id} facility={f} row={r} now={now} sex={sex} referred={referredTo(referrals, r)} />)}</ul>
        <div className="foot">
        {(hidden > 0 || all) && (
          <button type="button" className="link" onClick={() => setAll(!all)}>
            {all ? 'Show fewer' : `${hidden} more ${hidden === 1 ? 'program' : 'programs'}`}
          </button>
        )}
        <LogActions name={f.name} rows={[...rows, ...others]} sex={sex} />
        </div>
      </div>
      <p className="contact">
        {f.phone && <a href={tel(f.phone)} aria-label={`Call ${f.phoneLabel ?? f.name}, ${f.phone}`}>{f.phone}</a>}
        {f.phoneLabel && <span className="where">{f.phoneLabel}</span>}
        {f.email && <a href={`mailto:${f.email}`}>Email</a>}
        {f.website && <a href={website(f.website)} target="_blank" rel="noreferrer">Website</a>}
      </p>
    </article>
  );
});
