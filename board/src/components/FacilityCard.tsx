import { memo, type MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import type { Referral, Sex } from '../data/types';
import { mapsLink, tel, website } from '../lib/format';
import { driveLabel, miles, milesLabel, PITTSBURGH } from '../lib/geo';
import type { Result, Row } from '../lib/search';
import { referredTo } from '../lib/referrals';
import { LogActions } from './LogActions';
import { ProgramLine } from './ProgramLine';
import { Total } from './Total';
import { WhoTheyTake } from './WhoTheyTake';

interface Props { result: Result; now: number; sex: Sex | null; referrals: Referral[]; selected?: boolean; back: string }

export const FacilityCard = memo(function FacilityCard({ result, now, sex, referrals, selected, back }: Props) {
  const { facility: f, rows, others, possible, distance } = result;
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

  const line = (r: Row) => <ProgramLine key={r.program.id} facility={f} row={r} now={now} sex={sex} referred={referredTo(referrals, r)} />;

  return (
    <article className={`card ${result.status}${selected ? ' selected' : ''}`} id={`card-${f.id}`} onClick={openPage}>
      <header className="head">
        <div className="who">
          <h2>
            <Link to={`/facility/${f.id}`} state={{ back }}>{f.name}</Link>
            {f.outOfCounty && <span className="tag">Out of county</span>}
          </h2>
          <p className="where">
            {f.org !== f.name && <span className="org">{f.org} · </span>}
            {f.street ? <a href={mapsLink(place)} target="_blank" rel="noreferrer">{place}</a> : place || 'Address not listed'}
            {distance != null && <b> · {f.approx && 'about '}{milesLabel(distance)}</b>}
          </p>
          {f.outOfCounty && <p className="where">{drive && `${drive[0]!.toUpperCase()}${drive.slice(1)}. `}{f.transport ? 'Offers transport.' : 'Ask about transport.'} {county ? 'Takes county funding.' : 'Ask about county funding.'}</p>}
          {possible.length > 0 && <p className="tag maybe">Possible match: ask about {possible.join(', ')}</p>}
        </div>
        <LogActions name={f.name} rows={[...rows, ...others]} sex={sex}>
          {f.phone && <a className="call" href={tel(f.phone)}><span>Call{f.phoneLabel ? ` ${f.phoneLabel}` : ''}</span> {f.phone}</a>}
          {f.email && <a href={`mailto:${f.email}`}>Email</a>}
          {f.website && <a href={website(f.website)} target="_blank" rel="noreferrer">Website</a>}
        </LogActions>
      </header>
      <div className="spaces">
        <Total result={result} sex={sex} />
        <ul>{rows.map(line)}</ul>
        {others.length > 0 && <><p className="also">Also here, outside your filters</p><ul className="others">{others.map(line)}</ul></>}
      </div>
      <WhoTheyTake facility={f} programs={rows.map((r) => r.program)} />
    </article>
  );
});
