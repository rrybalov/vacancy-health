import { useCallback, useEffect, useState } from 'react';
import { source } from '../config';
import type { Board } from '../data/types';
import type { LastSave, Saved, ToastExtras } from './BoardContext';

const MINUTE = 60_000;

/** Loads the board once, keeps the clock current, and saves changes. */
export function useBoardData(showToast: (text: string, extras?: ToastExtras) => void) {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);
  const [lastSave, setLastSave] = useState<LastSave | null>(null);

  useEffect(() => {
    source.getBoard().then(setBoard, () => setFailed(true));
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE);
    return () => clearInterval(timer);
  }, []);

  const act = useCallback(
    async (change: Promise<Board>, done: string, { link, undone, onUndo, card }: Saved = {}) => {
      let saved = true;
      try {
        setBoard(await change);
      } catch {
        saved = false;
      }
      setNow(Date.now());
      if (!saved) return showToast('That didn’t save. Try again.');
      // Undo takes the change back and says so, in a message that has no Undo of its own.
      const undo = undone ? () => act(source.undoLast(), undone).then(onUndo) : undefined;
      // Only the newest save can be taken back, so any save replaces or clears the one before.
      setLastSave(undo && card ? { ...card, undo } : null);
      showToast(done, { link, undo });
    },
    [showToast],
  );

  return { board, failed, now, act, lastSave };
}
