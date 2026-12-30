import type { Point } from './geo';

/** One street in one ZIP code, with [house number, lat, lng, ...] anchors in degrees x 10,000. */
type Street = [name: string, zip: string, anchors: number[]];
export interface StreetFile {
  cities: Record<string, string>;
  streets: Street[];
}
export interface Address extends Point {
  label: string;
}

const SHORT: Record<string, string> = {
  street: 'st',
  avenue: 'ave',
  road: 'rd',
  boulevard: 'blvd',
  drive: 'dr',
  lane: 'ln',
  place: 'pl',
  highway: 'hwy',
  extension: 'ext',
  court: 'ct',
  circle: 'cir',
  terrace: 'ter',
  square: 'sq',
  parkway: 'pkwy',
  west: 'w',
  east: 'e',
  north: 'n',
  south: 's',
  saint: 'st',
  first: '1st',
  second: '2nd',
  third: '3rd',
  fourth: '4th',
  fifth: '5th',
  sixth: '6th',
  seventh: '7th',
  eighth: '8th',
  ninth: '9th',
  tenth: '10th',
};
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[.'’]/g, '')
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((w) => SHORT[w] ?? w);

/** Finds a house number between the two nearest known ones. */
function locate(anchors: number[], number: number | null): Point {
  const at = (i: number) => ({ lat: anchors[i + 1]! / 1e4, lng: anchors[i + 2]! / 1e4 });
  if (!number) return at(Math.floor(anchors.length / 6) * 3);
  const next = anchors.findIndex((v, i) => i % 3 === 0 && v >= number);
  if (next === -1) return at(anchors.length - 3);
  if (next === 0 || anchors[next] === number) return at(next);
  const a = at(next - 3),
    b = at(next);
  const t = (number - anchors[next - 3]!) / (anchors[next]! - anchors[next - 3]!);
  return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
}

/** Matches what someone typed, such as "435 shady" or "435 Shady Avenue, Pittsburgh 15206". Runs in the browser. */
export function findAddresses(file: StreetFile, text: string, limit = 6): Address[] {
  const words = normalize(text);
  const number = /^\d+$/.test(words[0] ?? '') && words.length > 1 ? Number(words.shift()) : null;
  const zip = words.find((w, i) => i > 0 && /^\d{5}$/.test(w));
  const rest = words.filter((w, i) => w !== zip && !(i > 0 && w === 'pa'));
  if (!rest.length || rest.join('').length < 3) return [];
  const found: { street: Street; score: number }[] = [];
  for (const street of file.streets) {
    const [name, z, anchors] = street;
    if (zip && z !== zip) continue;
    const parts = normalize(name);
    if (!parts.some((p) => p.startsWith(rest[0]!))) continue;
    const city = normalize(file.cities[z] ?? '');
    if (!rest.every((w) => [...parts, ...city].some((p) => p.startsWith(w)))) continue;
    // Best: the street starts with what was typed, and the house number falls in its known range.
    const starts = parts.slice(0, rest.length).every((p, i) => p.startsWith(rest[i]!));
    const whole = rest.slice(0, parts.length).join() === parts.join();
    const inRange =
      number &&
      anchors[0]! > 0 &&
      number >= anchors[0]! - 50 &&
      number <= anchors[anchors.length - 3]! + 50;
    found.push({
      street,
      score:
        (whole ? 4 : 0) +
        (starts ? 4 : 0) +
        (inRange ? 3 : 0) +
        (city[0] === 'pittsburgh' ? 1 : 0) +
        Math.min(anchors.length, 30) / 40,
    });
  }
  return found
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ street: [name, z, anchors] }) => ({
      label: `${number ? `${number} ` : ''}${name}, ${[file.cities[z], z].filter(Boolean).join(' ')}`,
      ...locate(anchors, number),
    }));
}

let file: Promise<StreetFile> | null = null;
/** The street list is our own file, so a typed address never leaves the browser. */
export function loadStreets(): Promise<StreetFile> {
  file ??= fetch(new URL(`${import.meta.env.BASE_URL}map/streets.json`, document.baseURI))
    .then((r) => {
      if (!r.ok) throw new Error('No street list');
      return r.json() as Promise<StreetFile>;
    })
    .catch((e: unknown) => {
      file = null;
      throw e;
    });
  return file;
}
