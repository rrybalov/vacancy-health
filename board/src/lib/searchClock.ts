/**
 * Search time, the pilot's measure of how long it takes to place someone: from the first thing a
 * referrer does on the board to the moment they log the referral. It holds nothing about the client.
 */

/** A break this long ends a search. The next thing the person does starts a new one. */
export const SEARCH_BREAK_MS = 30 * 60_000;

export interface SearchClock {
  /** When this search began. null between searches. */
  startedAt: number | null;
  /** The last time the person did anything on the board. */
  lastAt: number | null;
}

export const NOT_SEARCHING: SearchClock = { startedAt: null, lastAt: null };

/** The person did something on the board. Starts a search, or carries on with the one under way. */
export function step(clock: SearchClock, now: number): SearchClock {
  const away = clock.lastAt == null || now - clock.lastAt > SEARCH_BREAK_MS;
  return { startedAt: away || clock.startedAt == null ? now : clock.startedAt, lastAt: now };
}

/**
 * The referral that ended a search was taken back, so that search isn't over.
 * `before` is the clock from just before the referral. The search carries on from where it started.
 */
export function resume(before: SearchClock, now: number): SearchClock {
  return before.startedAt == null ? step(NOT_SEARCHING, now) : { ...before, lastAt: now };
}

/** A referral was logged. Gives how long the search took and leaves the clock ready for the next one. */
export function finish(clock: SearchClock, now: number): { ms: number | null; clock: SearchClock } {
  const { startedAt } = step(clock, now);
  return { ms: startedAt == null ? null : now - startedAt, clock: NOT_SEARCHING };
}
