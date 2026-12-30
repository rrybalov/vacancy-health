import { createContext, useContext } from 'react';
import type { Board } from '../data/types';

/** A link shown at the end of a toast, such as "Referrals" after logging one. */
export interface ToastLink {
  to: string;
  label: string;
}

/** What a message can carry besides its words. */
export interface ToastExtras {
  /** A link at the end, such as "Referrals" after logging one. */
  link?: ToastLink;
  /** Takes back what the message is about. Shown as an Undo button. */
  undo?: () => void;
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
  /** The program the change was for, and a few words for its card, such as "Referral logged: Hospital detox." */
  card?: { programId: string; text: string };
}

/**
 * The last referral, decline or count this person logged, while it can still be taken back.
 * The message with Undo goes away after a few seconds. The facility's card keeps this one until
 * the next change is saved, so nobody has to race the message.
 */
export interface LastSave {
  programId: string;
  text: string;
  undo: () => void;
}

export interface BoardContextValue {
  board: Board;
  /** The current time, refreshed every minute so "5m ago" stays true. */
  now: number;
  /** Saves a change, shows the new board, and says what happened. */
  act: (change: Promise<Board>, done: string, more?: Saved) => Promise<void>;
  lastSave: LastSave | null;
  /**
   * Shows a short message at the bottom of the screen, for something that wasn't a save.
   * Returns a way to take the message down early.
   */
  say: (text: string, extras?: ToastExtras) => () => void;
}

export const BoardContext = createContext<BoardContextValue | null>(null);

/** The board's data, for any screen inside the app shell. */
export function useBoard(): BoardContextValue {
  const value = useContext(BoardContext);
  if (!value) throw new Error('useBoard only works inside <App>.');
  return value;
}
