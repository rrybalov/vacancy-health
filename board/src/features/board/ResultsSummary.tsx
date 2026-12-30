import { ago, exactTime, plural } from '../../lib/format';
import { lastUpdate, type Result } from '../../lib/search';
import { Info } from '../../ui/Info';
import { ResultCount } from '../../ui/ResultCount';
import './ResultsSummary.css';

/** "49 facilities, 29 open", when any of them last sent an update, and what the statuses mean behind an "i". */
export function ResultsSummary({ results, now }: { results: Result[]; now: number }) {
  const open = results.filter((r) => r.status === 'open').length;
  const possible = results.filter((r) => r.possible.length).length;
  const last = lastUpdate(results);
  return (
    <div className="results-summary">
      <div>
        <ResultCount>
          <b>
            {plural(results.length, 'facility', 'facilities')},{' '}
            <span className="open-total">{open} open</span>
          </b>
          {possible > 0 && <span>{possible} possible, not confirmed</span>}
        </ResultCount>
        {/* Apart from the count, so a screen reader doesn't hear it again every minute. */}
        {last && (
          <p className="last-update" title={exactTime(last)}>
            Last updated {ago(last, now)}
          </p>
        )}
      </div>
      <Info label="What the statuses mean">
        Open: the program said it has room. Full: it said it doesn’t. Unknown: no update in twice
        its usual window, so call to check. Aging: an update is due. Possible match: nobody has
        confirmed one of the things you filtered on. Select a program’s name to see who it takes.
        More in Help.
      </Info>
    </div>
  );
}
