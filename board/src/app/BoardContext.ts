import { createContext, useContext } from 'react';
import type { Board } from '../data/types';

/** A link shown at the end of a toast, such as "Referrals" after logging one. */
export interface ToastLink {
  to: string;
  label: string;
}

/** What goes with the message that says a change was saved. */
export interface Saved {
  link?: ToastLink;
  /**
   * Puts Undo in the message, for a referral, a decline or a count logged from a card.
   * This is what the message says once the change has been taken back.
   */
  undone?: string;
  /** Anything else to put back when the change is undone. */
  onUndo?: () => void;
}

export interface BoardContextValue {
  board: Board;
  /** The current time, refreshed every minute so "5m ago" stays true. */
  now: number;
  /** Saves a change, shows the new board, and says what happened. */
  act: (change: Promise<Board>, done: string, more?: Saved) => Promise<void>;
}

export const BoardContext = createContext<BoardContextValue | null>(null);

/** The board's data, for any screen inside the app shell. */
export function useBoard(): BoardContextValue {
  const value = useContext(BoardContext);
  if (!value) throw new Error('useBoard only works inside <App>.');
  return value;
}
