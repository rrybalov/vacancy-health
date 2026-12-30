import { useCallback, useRef, useState } from 'react';
import type { ToastLink } from './BoardContext';

/** What a message can carry besides its words. */
export interface ToastExtras {
  /** A link at the end, such as "Referrals" after logging one. */
  link?: ToastLink;
  /** Takes back what the message is about. Shown as an Undo button. */
  undo?: () => void;
}
export interface ToastMessage extends ToastExtras {
  text: string;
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
    (text: string, extras?: ToastExtras) => {
      setToast({ text, ...extras });
      release();
    },
    [release],
  );

  return { toast, showToast, hold, release };
}
