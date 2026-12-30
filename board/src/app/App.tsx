import { useMemo } from 'react';
import { Outlet, ScrollRestoration } from 'react-router';
import { BoardContext } from './BoardContext';
import { Header } from './Header';
import { StatusStrip } from './StatusStrip';
import { Toast } from './Toast';
import { useBoardData } from './useBoardData';
import { useToast } from './useToast';

/** The shell around every screen: header, status strip, the screen itself, and the toast. */
export function App() {
  const { toast, showToast } = useToast();
  const { board, failed, now, act } = useBoardData(showToast);
  const value = useMemo(() => board && { board, now, act }, [board, now, act]);

  return (
    <>
      <a className="skip" href="#main">
        Skip to the board
      </a>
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
      <Toast message={toast} />
      <ScrollRestoration />
    </>
  );
}
