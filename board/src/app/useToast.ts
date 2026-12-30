import { useCallback, useRef, useState } from 'react';
import type { ToastLink } from './BoardContext';

export interface ToastMessage {
  text: string;
  link?: ToastLink;
}

const SHOW_FOR_MS = 8000;

/**
 * One short message at the bottom of the screen that goes away by itself.
 * `hold` keeps it up while someone points at it or tabs to its link, and `release` starts the clock again,
 * so nobody is rushed (WCAG 2.2.1).
 */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef(0);

  const hold = useCallback(() => clearTimeout(timer.current), []);
  const release = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), SHOW_FOR_MS);
  }, []);
  const showToast = useCallback(
    (text: string, link?: ToastLink) => {
      setToast({ text, link });
      release();
    },
    [release],
  );

  return { toast, showToast, hold, release };
}
