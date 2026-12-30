import { createContext, useContext } from 'react';
import type { Board } from '../data/types';

/** A link shown at the end of a toast, such as "My referrals" after logging one. */
export interface ToastLink {
  to: string;
  label: string;
}

export interface BoardContextValue {
  board: Board;
  /** The current time, refreshed every minute so "5m ago" stays true. */
  now: number;
  /** Saves a change, shows the new board, and says what happened. */
  act: (change: Promise<Board>, done: string, link?: ToastLink) => Promise<void>;
}

export const BoardContext = createContext<BoardContextValue | null>(null);

/** The board's data, for any screen inside the app shell. */
export function useBoard(): BoardContextValue {
  const value = useContext(BoardContext);
  if (!value) throw new Error('useBoard only works inside <App>.');
  return value;
}
