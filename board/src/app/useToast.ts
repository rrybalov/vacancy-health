import { useCallback, useRef, useState } from 'react';
import type { ToastLink } from './BoardContext';

export interface ToastMessage {
  text: string;
  link?: ToastLink;
}

const SHOW_FOR_MS = 8000;

/** One short message at the bottom of the screen that goes away by itself. */
export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timer = useRef(0);

  const showToast = useCallback((text: string, link?: ToastLink) => {
    setToast({ text, link });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), SHOW_FOR_MS);
  }, []);

  return { toast, showToast };
}
