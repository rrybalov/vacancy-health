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
  const where = [
    f.org !== f.name && !f.name.startsWith(f.org) && f.org,
    place || 'Address not listed',
  ].filter(Boolean).join(' · ');

  return (
    <article className={`card${selected ? ' selected' : ''}`} id={`card-${f.id}`}>
      <div className="who">
        <h2>
          <Link to={`/facility/${f.id}`} state={{ back }}>{f.name}</Link>
          {' '}{f.outOfCounty && <span className="tag">Out of county</span>}
        </h2>
        <p className="where">{distance != null && <b>{f.approx && 'About '}{milesLabel(distance)} · </b>}{where}</p>
        <p className="where">{takes(f, rows.map((r) => r.program))}</p>
        {possible.length > 0 && <p className="maybe">Possible match: ask about {possible.join(', ')}</p>}
      </div>
      <Total result={result} />
      <div className="spaces">
        <ul>{shown.map((r) => <ProgramLine key={r.program.id} row={r} now={now} sex={sex} />)}</ul>
        {(hidden > 0 || all) && (
          <button type="button" className="link" onClick={() => setAll(!all)}>
            {all ? 'Show fewer' : `${hidden} more ${hidden === 1 ? 'program' : 'programs'}`}
          </button>
        )}
      </div>
      <p className="contact">
        {f.phone && <a href={tel(f.phone)} aria-label={`Call ${f.phoneLabel ?? f.name}, ${f.phone}`}>{f.phone}</a>}
        {f.phoneLabel && <span className="where">{f.phoneLabel}</span>}
        {f.website && <a href={website(f.website)} target="_blank" rel="noreferrer">Website</a>}
      </p>
    </article>
  );
});
