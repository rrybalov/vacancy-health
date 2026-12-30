import type { Board, Facility, Program } from '../data/types';
import { driveLabel, miles, PITTSBURGH } from './geo';
import type { Row } from './search';

/** "Street, City, ZIP". The facility page adds the state, since its address opens in a maps site. */
export const addressOf = (f: Facility, withState = false) =>
  [f.street, f.city, f.zip && (withState ? `PA ${f.zip}` : f.zip)].filter(Boolean).join(', ');

/** What a caseworker needs to know before sending someone out of the county: the drive, transport and funding. */
export function travelNote(f: Facility, rows: Row[], distance: number | null): string {
  const drive =
    f.lat == null || f.lng == null
      ? null
      : distance != null
        ? `${driveLabel(distance)} from your location`
        : `${driveLabel(miles(PITTSBURGH, { lat: f.lat, lng: f.lng }))} from Pittsburgh`;
  const countyFunded = rows.some((r) => r.program.payers.includes('county'));
  return [
    drive && `${drive[0]!.toUpperCase()}${drive.slice(1)}.`,
    f.transport ? 'Offers transport.' : 'Ask about transport.',
    countyFunded ? 'Takes county funding.' : 'Ask about county funding.',
  ]
    .filter(Boolean)
    .join(' ');
}

/** How to refer someone: the program's own steps when it lists any, otherwise the usual route. */
export const referralSteps = (f: Facility) =>
  f.programs.find((p) => p.how)?.how ??
  (f.programs.some((p) => p.loca)
    ? 'Get a level of care assessment (LOCA), then call admissions.'
    : 'Call admissions.');

/** Finds a program and the facility it belongs to. */
export function findProgram(
  board: Board,
  programId: string,
): { facility: Facility; program: Program } | null {
  for (const facility of board.facilities) {
    const program = facility.programs.find((p) => p.id === programId);
    if (program) return { facility, program };
  }
  return null;
}
