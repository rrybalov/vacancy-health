import { plural } from '../../lib/format';
import type { Result } from '../../lib/search';
import { Info } from '../../ui/Info';
import { ResultCount } from '../../ui/ResultCount';
import './ResultsSummary.css';

/** "49 facilities, 29 open", with what the statuses mean behind an "i". */
export function ResultsSummary({ results }: { results: Result[] }) {
  const open = results.filter((r) => r.status === 'open').length;
  const possible = results.filter((r) => r.possible.length).length;
  return (
    <div className="results-summary">
      <ResultCount>
        <b>
          {plural(results.length, 'facility', 'facilities')}, {open} open
        </b>
        {possible > 0 && <span>{possible} possible, not confirmed</span>}
      </ResultCount>
      <Info label="What the statuses mean">
        Open: the program said it has room. Full: it said it doesn’t. Unknown: no update in twice
        its usual window, so call to check. Aging: an update is due. Possible match: nobody has
        confirmed one of the things you filtered on. Requires and Takes: the standard LOCA criteria
        for each level, so ask the program about its own rules. More in Help.
      </Info>
    </div>
  );
}
