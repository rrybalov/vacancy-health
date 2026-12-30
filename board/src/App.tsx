import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { Info } from './components/Info';
import { Logo } from './components/Logo';
import { county, source } from './config';
import type { Board } from './data/types';
import { ago, exactTime } from './lib/format';

const BoardContext = createContext<{ board: Board; now: number; act: (change: Promise<Board>, done: string) => Promise<void> } | null>(null);
export const useBoard = () => useContext(BoardContext)!;

/** What a Referrer sees. My programs and Admin join when those roles are built. */
const TABS = [{ to: '/', label: 'Board' }, { to: '/referrals', label: 'My referrals' }, { to: '/help', label: 'Help' }];

export function App() {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);

  useEffect(() => { source.getBoard().then(setBoard, () => setFailed(true)); }, []);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const [toast, setToast] = useState('');
  const timer = useRef(0);
  /** Saves a change, shows the new board and says what happened. */
  const act = useCallback(async (change: Promise<Board>, done: string) => {
    let message = done;
    try { setBoard(await change); } catch { message = 'That didn’t save. Try again.'; }
    setNow(Date.now());
    setToast(message);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(''), 8000);
  }, []);

  const updates = board ? Object.values(board.availability).flatMap((a) => (a ? [a.updatedAt] : [])) : [];
  const last = updates.length ? Math.max(...updates) : null;

  return (
    <>
      <a className="skip" href="#main">Skip to the board</a>
      <header className="top">
        <div className="wrap top-row">
          <Link to="/" className="brand" aria-label={`${county.name} bed board, home`}>
            {county.logo
              ? <img src={import.meta.env.BASE_URL + county.logo} alt={county.name} height="32" />
              : <span className="county">{county.name}</span>}
            <Logo />
          </Link>
          <nav aria-label="Main">
            {TABS.map((t) => <NavLink key={t.to} to={t.to} end>{t.label}</NavLink>)}
          </nav>
        </div>
      </header>
      {board && (
        <div className="strip">
          <div className="wrap strip-row">
            <Link to="/activity" className="pulse" title={last ? `${exactTime(last)}. Open the activity log` : 'Open the activity log'}>
              <b>{board.facilities.length} facilities</b>{last && ` · last update ${ago(last, now)}`}
            </Link>
            {board.sample && (
              <p className="sample">
                Sample counts, not real
                <Info label="About the sample data">
                  Facilities, addresses, phones and admission rules come from the public provider directory. Every open count,
                  update time and history entry is made up so the screens can be tested. What you log here clears when you refresh. Don’t place anyone from this page.
                </Info>
              </p>
            )}
          </div>
        </div>
      )}
      <main id="main" className="wrap">
        {failed && <p className="empty">The board didn’t load. Refresh the page to try again.</p>}
        {!board && !failed && <p className="empty">Loading the board.</p>}
        {board && <BoardContext value={{ board, now, act }}><Outlet /></BoardContext>}
      </main>
      <div className="toast" role="status">{toast && <p>{toast} {/^Referral logged/.test(toast) && <Link to="/referrals">My referrals</Link>}</p>}</div>
      <ScrollRestoration />
    </>
  );
}
