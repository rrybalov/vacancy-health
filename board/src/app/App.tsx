import { useMemo } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { BoardContext } from './BoardContext';
import { Header } from './Header';
import { StatusStrip } from './StatusStrip';
import { SkipLink } from '../ui/SkipLink';
import { Toast } from './Toast';
import { useBoardData } from './useBoardData';
import { useRouteFocus } from './useRouteFocus';
import { useSearchClock } from './useSearchClock';
import { useToast } from './useToast';

/** The shell around every screen: header, status strip, the screen itself, and the toast. */
export function App() {
  const { toast, showToast, hold, release } = useToast();
  useRouteFocus();
  useSearchClock();
  const { board, failed, now, act, lastSave } = useBoardData(showToast);
  const value = useMemo(
    () => board && { board, now, act, lastSave, say: showToast },
    [board, now, act, lastSave, showToast],
  );

  return (
    <>
      <SkipLink to="main">Skip to the main content</SkipLink>
      <Header />
      {board && <StatusStrip board={board} now={now} />}
      <main id="main" className="wrap">
        {failed && <p className="empty">The board didn’t load. Refresh the page to try again.</p>}
        {!board && !failed && <p className="empty">Loading the board.</p>}
        {value && (
          <BoardContext value={value}>
            <Outlet />
          </BoardContext>
        )}
      </main>
      <Toast message={toast} onHold={hold} onRelease={release} />
      <ScrollRestoration />
    </>
  );
}
