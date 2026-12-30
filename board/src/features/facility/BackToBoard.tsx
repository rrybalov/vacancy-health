import type { MouseEvent } from 'react';
import { Link, useLocation } from 'react-router';

/**
 * Returns to the board with the same search and the same spot in the list.
 * When the person came from the board, this is the browser's own Back, so the two always agree.
 */
export function BackToBoard() {
  // The board's search, passed along by the card that was clicked. Missing when the page was opened directly.
  const back = (useLocation().state as { back?: string } | null)?.back;

  const goBack = (e: MouseEvent) => {
    const opensNewTab = e.metaKey || e.ctrlKey;
    if (back == null || opensNewTab) return;
    e.preventDefault();
    window.history.back();
  };

  return (
    <Link
      className="back-link"
      to={{ pathname: '/', search: back ? `?${back}` : '' }}
      onClick={goBack}
    >
      Back to the board
    </Link>
  );
}
