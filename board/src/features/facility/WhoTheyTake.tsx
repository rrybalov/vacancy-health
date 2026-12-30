import type { Facility, Program } from '../../data/types';
import { admission } from '../../lib/rules';
import './WhoTheyTake.css';

/**
 * Who the facility takes as a whole: its LOCA levels, sex and ages, how to get in, and insurance.
 * Low-priority information: always visible, but quieter than the counts.
 * What each program requires is under that program's name (see AdmissionRules).
 */
export function WhoTheyTake({ facility, programs }: { facility: Facility; programs: Program[] }) {
  const a = admission(facility, programs);
  return (
    <dl className="who-they-take">
      {a.levels && (
        <div>
          <dt>LOCA level{a.levels.includes('·') && 's'}:</dt> <dd>{a.levels}</dd>
        </div>
      )}
      <div>
        <dt>Takes:</dt> <dd>{a.who}</dd>
      </div>
      {a.access && (
        <div>
          <dt>Getting in:</dt> <dd>{a.access}</dd>
        </div>
      )}
      {a.insurance && (
        <div>
          <dt>Insurance:</dt> <dd>{a.insurance}</dd>
        </div>
      )}
    </dl>
  );
}
