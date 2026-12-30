import { Link } from 'react-router';
import type { Board } from '../data/types';
import { ago, exactTime } from '../lib/format';
import { Info } from '../ui/Info';
import './StatusStrip.css';

/** When any program on the board last sent an update. */
function lastUpdate(board: Board): number | null {
  const times = Object.values(board.availability).flatMap((a) => (a ? [a.updatedAt] : []));
  return times.length ? Math.max(...times) : null;
}

/** The dark line under the header: how many facilities, how fresh the board is, and the sample-data warning. */
export function StatusStrip({ board, now }: { board: Board; now: number }) {
  const last = lastUpdate(board);
  return (
    <div className="status-strip">
      <div className="wrap status-strip-row">
        <Link
          to="/activity"
          className="board-pulse"
          title={last ? `${exactTime(last)}. Open the activity log` : 'Open the activity log'}
        >
          <b>{board.facilities.length} facilities</b>
          {last && ` · last update ${ago(last, now)}`}
        </Link>
        {board.sample && (
          <p className="sample-notice">
            Sample counts, not real
            <Info label="About the sample data">
              Facilities, addresses, phones and admission rules come from the public provider
              directory. Every open count, update time and history entry is made up so the screens
              can be tested. What you log here clears when you refresh. Don’t place anyone from this
              page.
            </Info>
          </p>
        )}
      </div>
    </div>
  );
}
