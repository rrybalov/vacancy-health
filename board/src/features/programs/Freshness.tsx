import { useState } from 'react';
import type { Availability } from '../../data/types';
import { ago, clock, exactTime, SOURCE_LABEL } from '../../lib/format';
import type { Row } from '../../lib/search';
import type { Freshness as FreshnessState } from '../../lib/status';
import './Freshness.css';

const HALF_DAY = 43_200_000;

/** "Updated 3h ago · email", "Aging, 1d ago · portal", or "Reported by a caseworker at Pathways, 5:41 AM". */
function describe(a: Availability, freshness: FreshnessState, now: number, exact: boolean): string {
  const when = exact ? exactTime(a.updatedAt) : ago(a.updatedAt, now);
  const lead = freshness === 'aging' ? 'Aging, ' : freshness === 'expired' ? 'Last heard ' : '';
  if (a.source !== 'caseworker') return `${lead || 'Updated '}${when} · ${SOURCE_LABEL[a.source]}`;
  if (freshness === 'expired') return `${lead}${when}`;
  // A phone report from today reads better with the time of day.
  const time = exact || now - a.updatedAt > HALF_DAY ? when : clock(a.updatedAt);
  return `${lead}${lead ? 'reported' : 'Reported'} by a ${a.by.replace(/^C/, 'c')}, ${time}`;
}

/** When a program's count was last updated and how. Click it to switch between "3h ago" and the exact time. */
export function Freshness({ row, now }: { row: Row; now: number }) {
  const [exact, setExact] = useState(false);
  const { availability: a, state } = row;
  if (!a) return <span className="freshness never">No recent update</span>;
  return (
    <button
      type="button"
      className={`freshness ${state.freshness}`}
      title={exactTime(a.updatedAt)}
      aria-label={`Updated ${exactTime(a.updatedAt)}, ${SOURCE_LABEL[a.source]}`}
      onClick={() => setExact(!exact)}
    >
      {describe(a, state.freshness, now, exact)}
    </button>
  );
}
