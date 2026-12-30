import { LEVEL } from '../data/levels';
import { countPhrase, day, plural } from './format';
import type { Row } from './search';

/** The short facts shown beside a program's name: next intake, waitlist, expected openings and referrals logged. */
export function programNotes(
  { program, availability: a, state }: Row,
  now: number,
  referred: number,
): string[] {
  const unit = LEVEL[program.level].unit;
  const notes: string[] = [];
  if (a && state.freshness !== 'expired') {
    if (a.nextIntake) notes.push(`next intake ${day(a.nextIntake, now)}`);
    if (a.waitlist) notes.push(`${a.waitlist} waiting`);
    if (a.expected)
      notes.push(
        `${plural(a.expected.count, unit === 'bed' ? 'bed' : 'slot')} opening ${day(a.expected.on, now)}`,
      );
  } else if (a) {
    // Too old to trust, so it is shown as what the program said last.
    notes.push(`was ${countPhrase(a, unit).toLowerCase()}`);
  }
  if (referred) notes.push(`${referred} referred`);
  return notes;
}
