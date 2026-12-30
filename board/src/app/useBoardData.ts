import { useCallback, useEffect, useState } from 'react';
import { source } from '../config';
import type { Board } from '../data/types';
import type { ToastLink } from './BoardContext';

const MINUTE = 60_000;

/** Loads the board once, keeps the clock current, and saves changes. */
export function useBoardData(showToast: (text: string, link?: ToastLink) => void) {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    source.getBoard().then(setBoard, () => setFailed(true));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(timer);
  }, []);

  const act = useCallback(
    async (change: Promise<Board>, done: string, link?: ToastLink) => {
      let saved = true;
      try {
        setBoard(await change);
      } catch {
        saved = false;
      }
      setNow(Date.now());
      if (saved) showToast(done, link);
      else showToast('That didn’t save. Try again.');
    },
    [showToast],
  );

  return { board, failed, now, act };
}
