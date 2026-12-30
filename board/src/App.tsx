import { createContext, useContext, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration } from 'react-router';
import { Info } from './components/Info';
import { Logo } from './components/Logo';
import { county, source } from './config';
import type { Board } from './data/types';
import { ago, exactTime } from './lib/format';

const BoardContext = createContext<{ board: Board; now: number } | null>(null);
export const useBoard = () => useContext(BoardContext)!;

/** Tabs appear here as their screens are built; each role will see only its own. */
const TABS = [{ to: '/', label: 'Board' }];

export function App() {
  const [board, setBoard] = useState<Board | null>(null);
  const [failed, setFailed] = useState(false);
  const [now, setNow] = useState(Date.now);

  useEffect(() => { source.getBoard().then(setBoard, () => setFailed(true)); }, []);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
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
              ? <img src={import.meta.env.BASE_URL + county.logo} alt={county.name} height="44" />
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
            <p>
              <b>{board.facilities.length} facilities</b>
              {last && <span title={exactTime(last)}>Last update {ago(last, now)}</span>}
            </p>
            {board.sample && (
              <p className="sample">
                Sample counts, not real availability
                <Info label="About the sample data">
                  Facilities, addresses, phones and admission rules come from the public provider directory. Every open count,
                  update time and history entry is made up so the screens can be tested. Don’t place anyone from this page.
                </Info>
              </p>
            )}
          </div>
        </div>
      )}
      <main id="main" className="wrap">
        {failed && <p className="empty">The board didn’t load. Refresh the page to try again.</p>}
        {!board && !failed && <p className="empty">Loading the board.</p>}
        {board && <BoardContext value={{ board, now }}><Outlet /></BoardContext>}
      </main>
      <ScrollRestoration />
    </>
  );
}
