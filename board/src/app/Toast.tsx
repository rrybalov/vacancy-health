import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router';
import { useMediaQuery } from '../lib/useMediaQuery';
import type { ToastMessage } from './useToast';
import './Toast.css';

interface Props {
  message: ToastMessage | null;
  /** Someone is pointing at the message or has tabbed to its link, so it should stay. */
  onHold: () => void;
  onRelease: () => void;
}

const TYPING = 'input, select, textarea, [contenteditable]';
/** A screen with a mouse or trackpad, which nearly always has a keyboard too. */
const HAS_KEYBOARD = '(hover: hover) and (pointer: fine)';
const UNDO_KEYS = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘Z' : 'Ctrl+Z';
/** Space kept between the message and whatever has the keyboard. */
const CLEAR = 8;

/**
 * Says what just happened, such as "Referral logged". Screen readers hear it too.
 * A referral, a decline or a count logged from a card can be taken back here with Undo, or with Ctrl+Z
 * (Cmd+Z on a Mac), so the keyboard doesn't have to leave the card. The message names that shortcut on a computer.
 */
export function Toast({ message, onHold, onRelease }: Props) {
  const undo = message?.undo;
  const showKeys = useMediaQuery(HAS_KEYBOARD);

  // The message covers the bottom of the screen. While it is up, the page scrolls far enough that
  // whatever the keyboard lands on sits above it, not under it (WCAG 2.4.11).
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!message || !box.current) return;
    const page = document.documentElement;
    const covered = innerHeight - box.current.getBoundingClientRect().top;
    page.style.scrollPaddingBottom = `${covered + CLEAR}px`;
    return () => {
      page.style.scrollPaddingBottom = '';
    };
  }, [message]);

  useEffect(() => {
    if (!undo) return;
    const onKey = (e: KeyboardEvent) => {
      const z = e.key.toLowerCase() === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey;
      // Inside a box someone is typing in, Ctrl+Z belongs to the typing.
      if (!z || (e.target as Element).closest?.(TYPING)) return;
      e.preventDefault();
      undo();
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, [undo]);

  // Pressing Undo takes the button away. The keyboard goes back to where it was before the button.
  const cameFrom = useRef<HTMLElement | null>(null);
  const pressUndo = () => {
    const back = cameFrom.current;
    undo?.();
    if (back?.isConnected) back.focus();
  };

  return (
    <div
      className="toast"
      ref={box}
      role="status"
      onPointerEnter={onHold}
      onPointerLeave={onRelease}
      onFocus={onHold}
      onBlur={onRelease}
    >
      {message && (
        <p>
          {message.text}
          {undo && (
            <span className="toast-undo">
              <button
                type="button"
                aria-keyshortcuts="Control+Z Meta+Z"
                onFocus={(e) => {
                  cameFrom.current = e.relatedTarget as HTMLElement | null;
                }}
                onClick={pressUndo}
              >
                Undo
              </button>
              {showKeys && <kbd aria-hidden="true">{UNDO_KEYS}</kbd>}
            </span>
          )}
          {message.link && <Link to={message.link.to}>{message.link.label}</Link>}
        </p>
      )}
    </div>
  );
}
