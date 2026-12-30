import { useId, useState } from 'react';
import { LEVEL } from '../../data/levels';
import type { Facility, Sex } from '../../data/types';
import { programNotes } from '../../lib/programNotes';
import type { Row } from '../../lib/search';
import { Chevron } from '../../ui/Chevron';
import { AdmissionRules } from './AdmissionRules';
import { Freshness } from './Freshness';
import { OpenCounts } from './OpenCounts';
import './ProgramLine.css';

interface Props {
  facility: Facility;
  row: Row;
  now: number;
  sex: Sex | null;
  /** Referrals logged since the program's last update. */
  referred: number;
  /** Show the admission rules without a click. */
  startOpen?: boolean;
}

/** One program inside a facility: its level, how fresh the count is, and what's open. The name opens its admission rules. */
export function ProgramLine({ facility, row, now, sex, referred, startOpen = false }: Props) {
  const [open, setOpen] = useState(startOpen);
  const rulesId = useId();
  const { program, state } = row;
  const level = LEVEL[program.level];
  const notes = programNotes(row, now, referred);

  return (
    <li className={state.status}>
      <div className="program-line">
        <span className="program-name">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={rulesId}
            title="Admission rules"
            onClick={() => setOpen(!open)}
          >
            <b>{level.name}</b>
            {level.asam && <span className="loca-code">{level.asam}</span>}
            <Chevron size={9} weight={2} />
          </button>
          {notes.length > 0 && (
            <span className={`program-extra${state.freshness === 'expired' ? ' old' : ''}`}>
              {notes.join(' · ')}
            </span>
          )}
        </span>
        <Freshness row={row} now={now} />
        <OpenCounts row={row} sex={sex} />
      </div>
      {open && <AdmissionRules facility={facility} program={program} id={rulesId} />}
    </li>
  );
}
