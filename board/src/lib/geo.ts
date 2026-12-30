export interface Point {
  lat: number;
  lng: number;
}

/** Straight-line miles. */
export function miles(a: Point, b: Point): number {
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(h));
}

export const milesLabel = (m: number) =>
  m < 1 ? 'Under 1 mile' : `${m < 10 ? m.toFixed(1) : Math.round(m)} miles`;

export const PITTSBURGH: Point = { lat: 40.4406, lng: -79.9959 };

/** A rough drive time from straight-line miles: city streets first, then highway. Always shown as "about". */
export function driveLabel(straight: number): string {
  const road = straight * 1.2;
  const hours =
    Math.min(road, 10) / 25 +
    Math.min(Math.max(road - 10, 0), 20) / 45 +
    Math.max(road - 30, 0) / 62;
  const minutes = Math.max(5, Math.round((hours * 60) / 5) * 5);
  const h = Math.floor(minutes / 60),
    m = minutes % 60;
  return `about ${[h && `${h}h`, m && `${m}m`].filter(Boolean).join(' ')} drive`;
}
