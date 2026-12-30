export interface Point { lat: number; lng: number }

/** Straight-line miles. Drive times need the back end. */
export function miles(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

export const milesLabel = (m: number) => (m < 1 ? 'Under 1 mile' : `${m < 10 ? m.toFixed(1) : Math.round(m)} miles`);
