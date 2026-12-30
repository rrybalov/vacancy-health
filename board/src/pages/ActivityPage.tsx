import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useBoard } from '../App';
import { Info } from '../components/Info';
import { source } from '../config';
import { LEVEL, LEVELS } from '../data/levels';
import type { Change } from '../data/types';
import { ago, exactTime, plural, SOURCE_LABEL } from '../lib/format';

const PAGE = 100;
const dayOf = (at: number) => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function ActivityPage() {
  const { board, now } = useBoard();
  const [params, setParams] = useSearchParams();
  const [log, setLog] = useState<Change[] | null>(null);
  const [shown, setShown] = useState(PAGE);
  useEffect(() => { source.getActivity().then(setLog, () => setLog([])); }, [board]);

  const programs = useMemo(() => new Map(board.facilities.flatMap((f) => f.programs.map((p) => [p.id, { f, p }] as const))), [board.facilities]);
  const get = (k: string) => params.get(k) ?? '';
  const put = (k: string, v: string) => { setShown(PAGE); setParams((prev) => { const next = new URLSearchParams(prev); if (v) next.set(k, v); else next.delete(k); return next; }, { replace: true, preventScrollReset: true }); };
  const rows = (log ?? []).filter((c) => {
    const { f, p } = programs.get(c.programId)!;
    return (!get('facility') || f.id === get('facility')) && (!get('level') || p.level === get('level')) && (!get('by') || c.by === get('by'))
      && (!get('source') || c.source === get('source')) && (!get('from') || dayOf(c.at) >= get('from')) && (!get('to') || dayOf(c.at) <= get('to'));
  });
  const users = [...new Set((log ?? []).map((c) => c.by))].sort();
  const pick = (key: string, label: string, options: [string, string][]) => (
    <label className="pick">{label}
      <select value={get(key)} onChange={(e) => put(key, e.target.value)}><option value="">Any</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
    </label>
  );

  return (
    <>
      <h1 className="title">Activity log <Info label="About this log">Every change to a count: who made it, when, how, and the old and new value. Entries can’t be edited or deleted.</Info></h1>
      <div className="filters">
        <div className="picks">
          {pick('facility', 'Facility', board.facilities.map((f): [string, string] => [f.id, f.name]).sort((a, b) => a[1].localeCompare(b[1])))}
          {pick('level', 'Program', LEVELS.map((l) => [l.code, l.name]))}
          {pick('by', 'User', users.map((u) => [u, u]))}
          {pick('source', 'Source', Object.entries(SOURCE_LABEL))}
          <label className="pick">From<input type="date" value={get('from')} onChange={(e) => put('from', e.target.value)} /></label>
          <label className="pick">To<input type="date" value={get('to')} onChange={(e) => put('to', e.target.value)} /></label>
          {[...params.keys()].length > 0 && <button type="button" className="link" onClick={() => setParams({}, { replace: true })}>Clear</button>}
        </div>
      </div>
      {log && <p className="count" role="status"><b>{plural(rows.length, 'change')}</b></p>}
      <ul className="table">
        {rows.slice(0, shown).map((c) => {
          const { f, p } = programs.get(c.programId)!;
          return (
            <li key={c.id}><div className="tr">
              <Link to={`/facility/${f.id}`}><b>{f.name}</b></Link>
              <span>{LEVEL[p.level].name}</span>
              <span>{c.from} to <b>{c.to}</b>{c.note && <small> ({c.note})</small>}</span>
              <span className="where">{SOURCE_LABEL[c.source]}, {c.by}</span>
              <span className="where" title={ago(c.at, now)}>{exactTime(c.at)}</span>
            </div></li>
          );
        })}
      </ul>
      {rows.length > shown && <button type="button" className="link" onClick={() => setShown(shown + PAGE)}>Show {Math.min(PAGE, rows.length - shown)} more</button>}
    </>
  );
}
