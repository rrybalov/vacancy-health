import { memo, useState } from 'react';
import { Link } from 'react-router';
import type { Sex } from '../data/types';
import { tel, website } from '../lib/format';
import { milesLabel } from '../lib/geo';
import type { Result } from '../lib/search';
import { takes } from '../lib/rules';
import { ProgramLine } from './ProgramLine';
import { Total } from './Total';

const FIRST = 4;

interface Props { result: Result; now: number; sex: Sex | null; selected?: boolean; back: string }

export const FacilityCard = memo(function FacilityCard({ result, now, sex, selected, back }: Props) {
  const [all, setAll] = useState(false);
  const { facility: f, rows, others, possible, distance } = result;
  const shown = all ? [...rows, ...others] : rows.slice(0, FIRST);
  const hidden = rows.length + others.length - shown.length;
  const place = [f.street, f.city, f.zip].filter(Boolean).join(', ');

  return (
    <article className={`card${selected ? ' selected' : ''}`} id={`card-${f.id}`}>
      <div className="who">
        <h2><Link to={`/facility/${f.id}`} state={{ back }}>{f.name}</Link></h2>
        {f.org !== f.name && <p className="org">{f.org}</p>}
        <p className="where">
          {place || 'Address not listed'}
          {distance != null && <b> · {f.approx && 'about '}{milesLabel(distance)}</b>}
        </p>
        {(f.outOfCounty || possible.length > 0) && (
          <p className="tags">
            {f.outOfCounty && <span className="tag">Out of county</span>}
            {possible.length > 0 && <span className="tag maybe">Possible match: ask about {possible.join(', ')}</span>}
          </p>
        )}
        <p className="takes">{takes(f, rows.map((r) => r.program))}</p>
        <p className="contact">
          {f.phone && <a className="call" href={tel(f.phone)}><span>Call{f.phoneLabel ? ` ${f.phoneLabel}` : ''}</span> {f.phone}</a>}
          {f.website && <a href={website(f.website)} target="_blank" rel="noreferrer">Website</a>}
        </p>
      </div>
      <div className="spaces">
        <Total result={result} />
        <ul>{shown.map((r) => <ProgramLine key={r.program.id} row={r} now={now} sex={sex} />)}</ul>
        {(hidden > 0 || all) && (
          <button type="button" className="link" onClick={() => setAll(!all)}>
            {all ? 'Show fewer programs' : `Show ${hidden} more ${hidden === 1 ? 'program' : 'programs'}`}
          </button>
        )}
      </div>
    </article>
  );
});
