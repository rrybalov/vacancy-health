import { useCallback, useRef, useState } from 'react';
import type { ToastExtras } from './BoardContext';

export interface ToastMessage extends ToastExtras {
  text: string;
}

const SHOW_FOR_MS = 8000;

/**
 * One short message at the bottom of the screen that goes away by itself.
 * `hold` keeps it up while someone points at it or tabs to its link, and `release` starts the clock again.
 * Nothing can only be done from here: Undo for a save is also on the facility's card (WCAG 2.2.1).
 */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef(0);

  const hold = useCallback(() => clearTimeout(timer.current), []);
  const release = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), SHOW_FOR_MS);
  }, []);
  /** Shows a message. Returns a way to take it down early, which does nothing once another message has replaced it. */
  const showToast = useCallback(
    (text: string, extras?: ToastExtras) => {
      const message = { text, ...extras };
      setToast(message);
      release();
      return () => setToast((showing) => (showing === message ? null : showing));
    },
    [release],
  );

  return { toast, showToast, hold, release };
}
