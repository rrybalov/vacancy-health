import zips from '../data/zips.json';
import type { Point } from './geo';

/** Where a search is centered: a ZIP code, a typed address, or the browser's location. */
export interface Place extends Point {
  label: string;
}

/** The distance limits someone can pick once a location is set, in miles. */
export const DISTANCES = [2, 5, 10, 25, 50];
/** The limit a new location starts with. */
export const STARTING_DISTANCE = 10;

const ZIPS = zips as unknown as Record<string, [number, number] | undefined>;

/** The middle of a Pennsylvania ZIP code, or null when it isn't one. */
export function placeForZip(zip: string): Place | null {
  const at = ZIPS[zip];
  return at ? { label: zip, lat: at[0], lng: at[1] } : null;
}
