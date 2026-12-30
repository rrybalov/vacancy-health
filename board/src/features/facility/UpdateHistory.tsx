import { useMemo } from 'react';
import { Link } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { LEVEL } from '../../data/levels';
import type { Change, Facility } from '../../data/types';
import { ago, exactTime, SOURCE_LABEL } from '../../lib/format';
import { useActivityLog } from '../activity/useActivityLog';

/** How many changes show before the link to the full log. */
const SHOWN = 5;

/** The last few changes to this facility's counts, with a link to the full log. */
export function UpdateHistory({ facility }: { facility: Facility }) {
  const { now } = useBoard();
  const log = useActivityLog();
  // null while the log loads.
  const history = useMemo(
    () =>
      log &&
      log
        .filter((change) => facility.programs.some((p) => p.id === change.programId))
        .slice(0, SHOWN),
    [log, facility],
  );
  const levelOf = (change: Change) =>
    LEVEL[facility.programs.find((p) => p.id === change.programId)!.level];

  return (
    <section>
      <h2>Update history</h2>
      {history && history.length > 0 && (
        <ol className="history">
          {history.map((change) => (
            <li key={change.id}>
              <p>
                <b>{levelOf(change).name}</b>: {change.from} to <b>{change.to}</b>
                {change.note && ` (${change.note})`}
              </p>
              <p className="where" title={exactTime(change.at)}>
                {ago(change.at, now)},{' '}
                {change.source === 'caseworker'
                  ? change.by
                  : `${SOURCE_LABEL[change.source]}, ${change.by}`}
              </p>
            </li>
          ))}
        </ol>
      )}
      {history && history.length > 0 && (
        <Link className="link" to={`/activity?facility=${facility.id}`}>
          Full activity log
        </Link>
      )}
      {history?.length === 0 && <p className="where">No updates yet. Call to ask what’s open.</p>}
    </section>
  );
}
