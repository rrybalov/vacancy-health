import { Suspense, useMemo } from 'react';
import type { Result } from '../../lib/search';
import { BoardMap } from '../map/lazy';

/** A small map with one pin. Left out when the facility has no listed location. */
export function FacilityMap({ result }: { result: Result }) {
  const { facility } = result;
  const pins = useMemo(() => [result], [result]);
  return (
    <>
      {facility.lat != null && (
        <Suspense fallback={<div className="map small" />}>
          <BoardMap results={pins} place={null} selected={null} small />
        </Suspense>
      )}
      {facility.approx && (
        <p className="where">The pin shows the ZIP code area, not the exact address.</p>
      )}
    </>
  );
}
