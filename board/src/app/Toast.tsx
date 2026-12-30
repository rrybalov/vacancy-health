import { useEffect, useRef } from 'react';
import { Link } from 'react-router';
import type { ToastMessage } from './useToast';
import './Toast.css';

interface Props {
  message: ToastMessage | null;
  /** Someone is pointing at the message or has tabbed to its link, so it should stay. */
  onHold: () => void;
  onRelease: () => void;
}

const TYPING = 'input, select, textarea, [contenteditable]';

/**
 * Says what just happened, such as "Referral logged". Screen readers hear it too.
 * A referral, a decline or a count logged from a card can be taken back here with Undo, or with Ctrl+Z
 * (Cmd+Z on a Mac), so the keyboard doesn't have to leave the card.
 */
export function Toast({ message, onHold, onRelease }: Props) {
  const undo = message?.undo;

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
          )}
          {message.link && <Link to={message.link.to}>{message.link.label}</Link>}
        </p>
      )}
    </div>
  );
}
