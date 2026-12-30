import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';

/**
 * After a move to another screen, puts the keyboard on that screen's heading, so the next Tab starts there
 * and a screen reader says where it is. Coming back to the board from a facility, it goes to that facility's
 * card instead, so nobody has to find their place again.
 */
export function useRouteFocus() {
  const { pathname } = useLocation();
  const last = useRef(pathname);
  useEffect(() => {
    const from = last.current;
    last.current = pathname;
    if (from === pathname) return;
    const facility = pathname === '/' ? from.match(/^\/facility\/(.+)/)?.[1] : null;
    const card = facility && document.querySelector(`#card-${CSS.escape(facility)} h2 a`);
    const target = card || document.querySelector('main h1') || document.getElementById('main');
    if (!(target instanceof HTMLElement)) return;
    if (!card) target.tabIndex = -1;
    // The browser puts the page back where it was scrolled, so focusing must not scroll it again.
    target.focus({ preventScroll: true });
  }, [pathname]);
}
