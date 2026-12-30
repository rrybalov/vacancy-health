import type { Facility, Program } from '../../data/types';
import { admission, type Line } from '../../lib/rules';
import './WhoTheyTake.css';

function Lines({ lines }: { lines: Line[] }) {
  return lines.map((line) => (
    <span key={line.text}>
      {line.label && <em>{line.label}: </em>}
      {line.text}
    </span>
  ));
}

/**
 * LOCA levels, what a client needs first (Requires), and who the place is for (Takes).
 * Low-priority information: always visible, but quieter than the counts.
 */
export function WhoTheyTake({ facility, programs }: { facility: Facility; programs: Program[] }) {
  const a = admission(facility, programs);
  return (
    <dl className="who-they-take">
      {a.levels && (
        <div className="wide">
          <dt>LOCA level{a.levels.includes('·') && 's'}:</dt> <dd>{a.levels}</dd>
        </div>
      )}
      {a.requires.length > 0 && (
        <div>
          <dt>Requires:</dt>{' '}
          <dd>
            <Lines lines={a.requires} />
          </dd>
        </div>
      )}
      <div>
        <dt>Takes:</dt>{' '}
        <dd>
          {a.takes.length === 1 ? (
            `${a.who}. ${a.takes[0]!.text}`
          ) : (
            <>
              <span>{a.who}</span>
              <Lines lines={a.takes} />
            </>
          )}
        </dd>
      </div>
      {a.access && (
        <div className="wide">
          <dt>Getting in:</dt> <dd>{a.access}</dd>
        </div>
      )}
      {a.insurance && (
        <div className="wide">
          <dt>Insurance:</dt> <dd>{a.insurance}</dd>
        </div>
      )}
    </dl>
  );
}
