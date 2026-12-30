import { Link } from 'react-router';
import { LEVEL } from '../../data/levels';
import type { Change, Facility, Program } from '../../data/types';
import { ago, exactTime, SOURCE_LABEL } from '../../lib/format';

interface Props {
  change: Change;
  facility: Facility;
  program: Program;
  now: number;
}

/** One change to a count: where, which program, old and new value, how it came in and who made it, and when. */
export function ActivityRow({ change, facility, program, now }: Props) {
  return (
    <li>
      <div className="table-row">
        <Link to={`/facility/${facility.id}`}>
          <b>{facility.name}</b>
        </Link>
        <span>{LEVEL[program.level].name}</span>
        <span>
          {change.from} to <b>{change.to}</b>
          {change.note && <small> ({change.note})</small>}
        </span>
        <span className="where">
          {SOURCE_LABEL[change.source]}, {change.by}
        </span>
        <span className="where" title={ago(change.at, now)}>
          {exactTime(change.at)}
        </span>
      </div>
    </li>
  );
}
