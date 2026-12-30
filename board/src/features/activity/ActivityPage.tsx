import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useBoard } from '../../app/BoardContext';
import { usePageTitle } from '../../app/usePageTitle';
import { plural } from '../../lib/format';
import { Info } from '../../ui/Info';
import { PageTitle } from '../../ui/PageTitle';
import { ResultCount } from '../../ui/ResultCount';
import { ActivityFilterBar } from './ActivityFilterBar';
import {
  type ActivityFilterKey,
  matchesActivityFilters,
  readActivityFilters,
} from './activityFilters';
import { ActivityRow } from './ActivityRow';
import { useActivityLog } from './useActivityLog';
import './ActivityPage.css';

/** How many rows show at first, and how many each "Show more" adds. */
const PAGE = 100;

/** Every change to a count, newest first, with filters. Entries can't be edited or deleted. */
export function ActivityPage() {
  const { board, now } = useBoard();
  usePageTitle('Activity log');
  const log = useActivityLog();
  const [params, setParams] = useSearchParams();
  const [shown, setShown] = useState(PAGE);

  const filters = readActivityFilters(params);
  const setFilter = (key: ActivityFilterKey, value: string) => {
    setShown(PAGE);
    setParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };
  const hasFilters = [...params.keys()].length > 0;
  const clear = () => setParams({}, { replace: true });

  // Each change names only its program, so look up the facility and program by that id.
  const programs = useMemo(
    () =>
      new Map(
        board.facilities.flatMap((facility) =>
          facility.programs.map((program) => [program.id, { facility, program }] as const),
        ),
      ),
    [board.facilities],
  );
  const changes = (log ?? []).filter((change) =>
    matchesActivityFilters(change, programs.get(change.programId)!, filters),
  );
  const users = [...new Set((log ?? []).map((change) => change.by))].sort();

  return (
    <>
      <PageTitle
        info={
          <Info label="About this log">
            Every change to a count: who made it, when, how, and the old and new value. Entries
            can’t be edited or deleted.
          </Info>
        }
      >
        Activity log
      </PageTitle>
      <ActivityFilterBar
        filters={filters}
        facilities={board.facilities}
        users={users}
        onChange={setFilter}
        onClear={hasFilters ? clear : undefined}
      />
      {log && (
        <ResultCount>
          <b>{plural(changes.length, 'change')}</b>
        </ResultCount>
      )}
      <ul className="table">
        {changes.slice(0, shown).map((change) => (
          <ActivityRow
            key={change.id}
            change={change}
            {...programs.get(change.programId)!}
            now={now}
          />
        ))}
      </ul>
      {changes.length > shown && (
        <button type="button" className="link" onClick={() => setShown(shown + PAGE)}>
          Show {Math.min(PAGE, changes.length - shown)} more
        </button>
      )}
    </>
  );
}
