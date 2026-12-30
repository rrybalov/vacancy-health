import type { Change, Facility, Program } from '../../data/types';

/** What the activity log can be narrowed by. An empty value means "any". */
export interface ActivityFilters {
  /** A facility's id. */
  facility: string;
  /** A level of care code. */
  level: string;
  /** Who made the change. */
  by: string;
  /** How the change came in, such as email or portal. */
  source: string;
  /** First and last day to include, as YYYY-MM-DD. */
  from: string;
  to: string;
}

export type ActivityFilterKey = keyof ActivityFilters;

/** Reads the filters from the page address, so a filtered log can be bookmarked or shared. */
export function readActivityFilters(params: URLSearchParams): ActivityFilters {
  const get = (key: ActivityFilterKey) => params.get(key) ?? '';
  return {
    facility: get('facility'),
    level: get('level'),
    by: get('by'),
    source: get('source'),
    from: get('from'),
    to: get('to'),
  };
}

/** The day something happened, as YYYY-MM-DD in the viewer's own time zone, to compare with a date field. */
function dayOf(at: number): string {
  const d = new Date(at);
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

export function matchesActivityFilters(
  change: Change,
  { facility, program }: { facility: Facility; program: Program },
  filters: ActivityFilters,
): boolean {
  return (
    (!filters.facility || facility.id === filters.facility) &&
    (!filters.level || program.level === filters.level) &&
    (!filters.by || change.by === filters.by) &&
    (!filters.source || change.source === filters.source) &&
    (!filters.from || dayOf(change.at) >= filters.from) &&
    (!filters.to || dayOf(change.at) <= filters.to)
  );
}
