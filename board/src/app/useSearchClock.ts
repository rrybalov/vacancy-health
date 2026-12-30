import { useEffect } from 'react';
import { useLocation } from 'react-router';
import { finish, NOT_SEARCHING, step } from '../lib/searchClock';

let clock = NOT_SEARCHING;

/** Called when a referral is logged. Returns the search time in milliseconds and starts over. */
export function takeSearchTime(): number | null {
  const done = finish(clock, Date.now());
  clock = done.clock;
  return done.ms;
}

// A burst of scrolling or typing is one step, not hundreds.
const AT_MOST_EVERY_MS = 2000;
const SIGNS = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;

/**
 * Keeps the search clock running while someone looks for a place on the board or a facility page.
 * Time on the other screens doesn't count as searching.
 */
export function useSearchClock() {
  const { pathname } = useLocation();
  const searching = pathname === '/' || pathname.startsWith('/facility/');

  useEffect(() => {
    if (!searching) return;
    let last = Date.now();
    clock = step(clock, last);
    const note = () => {
      const now = Date.now();
      if (now - last < AT_MOST_EVERY_MS) return;
      last = now;
      clock = step(clock, now);
    };
    for (const sign of SIGNS) addEventListener(sign, note, { capture: true, passive: true });
    return () => {
      for (const sign of SIGNS) removeEventListener(sign, note, { capture: true });
    };
  }, [searching]);
}
