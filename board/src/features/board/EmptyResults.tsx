interface Props {
  hasDistanceLimit: boolean;
  openNow: boolean;
  /** Whether the closest programs with no recent update are listed below. */
  hasNearest: boolean;
}

/** Shown when nothing fits. Names the filter most likely to be in the way. */
export function EmptyResults({ hasDistanceLimit, openNow, hasNearest }: Props) {
  const ways = [hasDistanceLimit && 'widen the distance', openNow && 'turn off Open now']
    .filter(Boolean)
    .join(' or ');
  const advice = ways ? ways[0]!.toUpperCase() + ways.slice(1) : 'Remove a filter above';
  return (
    <div className="empty">
      <p>
        <b>Nothing fits all of these filters.</b> {advice} to see more programs.
      </p>
      {hasNearest && <p>These are the closest programs with no recent update. Call to check.</p>}
    </div>
  );
}
