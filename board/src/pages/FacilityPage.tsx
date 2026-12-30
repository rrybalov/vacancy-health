import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useBoard } from '../App';
import { Info } from '../components/Info';
import { ProgramLine } from '../components/ProgramLine';
import { Total } from '../components/Total';
import { county, source } from '../config';
import { LEVEL } from '../data/levels';
import type { Change, Facility, Program } from '../data/types';
import { NO_FILTERS, OPTIONS } from '../lib/filters';
import { ago, exactTime, SOURCE_LABEL, tel, website } from '../lib/format';
import { facilityRows, summarize } from '../lib/search';

const BoardMap = lazy(() => import('../components/BoardMap'));
const ASK = null;
type Value = string | null;

const labels = <T extends string>(opts: [T, string][], have: string[]) => opts.filter(([v]) => have.includes(v)).map(([, l]) => l).join(', ') || ASK;

function rules(f: Facility, p: Program): [string, Value][] {
  const sex = p.sex && (p.sex.length === 2 ? 'Men and women' : p.sex[0] === 'm' ? 'Men only' : 'Women only');
  const clinical: [string, Value][] = p.level === 'SHELTER' ? [] : [
    ['Level of care assessment', p.loca ? 'LOCA required' : 'Not listed as required'],
    ['Insurance', labels([...OPTIONS.payer, ['selfpay', 'Self-pay']], p.payers)],
    ['MOUD', labels(OPTIONS.moud, p.moud)],
  ];
  return [
    ['Ages', p.ages.length ? p.ages.map((a) => (a === 'adults' ? 'Adults' : 'Adolescents')).join(' and ') : ASK],
    ['Sex', sex],
    ...clinical,
    ['Works with', labels(OPTIONS.pops, p.pops)],
    ['Court orders', f.courtOrdered ? 'Accepts court-ordered outpatient treatment' : ASK],
    ['Probation or parole', p.pops.includes('justice') ? 'Works with justice-involved clients, confirm details' : ASK],
    ['Pending charges', ASK],
    ['Offense history not accepted', ASK],
  ];
}

export function FacilityPage() {
  const { id } = useParams();
  const { board, now } = useBoard();
  const back = (useLocation().state as { back?: string } | null)?.back;
  const [history, setHistory] = useState<Change[] | null>(null);
  const [all, setAll] = useState(false);
  const f = board.facilities.find((x) => x.id === id);

  useEffect(() => {
    let live = true;
    if (id) source.getHistory(id).then((h) => { if (live) setHistory(h); }, () => { if (live) setHistory([]); });
    return () => { live = false; };
  }, [id]);
  const result = useMemo(() => f && summarize(f, facilityRows(board, f, now, NO_FILTERS), [], null), [board, f, now]);
  const pins = useMemo(() => (result ? [result] : []), [result]);

  if (!f || !result) return <p className="empty">This facility isn’t on the board. <Link to="/">Go to the board</Link></p>;
  const place = [f.street, f.city, f.zip && `PA ${f.zip}`].filter(Boolean).join(', ');

  return (
    <div className="facility">
      <Link className="back" to={{ pathname: '/', search: back ? `?${back}` : '' }}>Back to the board</Link>
      <header>
        <div>
          <h1>{f.name}{' '}{f.outOfCounty && <span className="tag">Out of county</span>}</h1>
          {f.org !== f.name && <p className="org">{f.org}</p>}
        </div>
        <Total result={result} />
      </header>

      <div className="columns">
        <div>
          <section>
            <h2>What’s open</h2>
            <ul className="lines">{result.rows.map((r) => <ProgramLine key={r.program.id} row={r} now={now} sex={null} />)}</ul>
          </section>

          <section>
            <h2>Admission rules <Info label="Where these rules come from">From the public provider directory. A rule nobody has confirmed says so. Programs will be able to confirm and correct their own.</Info></h2>
            {result.rows.map(({ program: p }, i) => (
              <details key={p.id} open={i === 0} className="rules">
                <summary>{LEVEL[p.level].name}{LEVEL[p.level].asam && <span className="code">{LEVEL[p.level].asam}</span>}</summary>
                <dl>{rules(f, p).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={v ? '' : 'unknown'}>{v ?? 'Unknown, ask the program'}</dd></div>)}</dl>
              </details>
            ))}
          </section>

          <section>
            <h2>Update history</h2>
            {history && history.length > 0 && (
              <ol className="history">
                {(all ? history : history.slice(0, 5)).map((c) => {
                  const p = f.programs.find((x) => x.id === c.programId)!;
                  return (
                    <li key={c.id}>
                      <p><b>{LEVEL[p.level].name}</b>: {c.from} to <b>{c.to}</b></p>
                      <p className="where" title={exactTime(c.at)}>{ago(c.at, now)}, {c.source === 'caseworker' ? c.by : `${SOURCE_LABEL[c.source]}, ${c.by}`}</p>
                    </li>
                  );
                })}
              </ol>
            )}
            {history && history.length > 5 && <button type="button" className="link" onClick={() => setAll(!all)}>{all ? 'Show the last 5' : `Show all ${history.length} updates`}</button>}
            {history?.length === 0 && <p className="where">No updates yet. Call to ask what’s open.</p>}
          </section>
        </div>

        <aside>
          <section className="contact-card">
            <h2>Start a referral</h2>
            {f.phone && <a className="button" href={tel(f.phone)}>Call {f.phoneLabel ? `${f.phoneLabel} ` : ''}{f.phone}</a>}
            {f.website && <a href={website(f.website)} target="_blank" rel="noreferrer">Open the website</a>}
            {f.access && <p>{f.access}</p>}
            {f.note && <p>{f.note}</p>}
            {f.kind === 'shelter' && <p>For families, or to check shelter vacancies, call Allegheny Link at <a href={tel(county.linkPhone)}>{county.linkPhone}</a>.</p>}
            <dl>
              <div><dt>Address</dt><dd>{f.street ? <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`} target="_blank" rel="noreferrer">{place}</a> : 'Not listed'}</dd></div>
              <div><dt>Hours</dt><dd className={f.hours ? '' : 'unknown'}>{f.hours ?? 'Unknown, ask the program'}</dd></div>
              <div><dt>Transport</dt><dd className={f.transport ? '' : 'unknown'}>{f.transport ? 'Offers help with transport' : 'Unknown, ask the program'}</dd></div>
              <div><dt>Languages</dt><dd className={f.languages.length ? '' : 'unknown'}>{f.languages.length ? ['English', ...f.languages].join(', ') : 'Unknown, ask the program'}</dd></div>
            </dl>
          </section>
          {f.lat != null && (
            <Suspense fallback={<div className="map small" />}>
              <BoardMap results={pins} place={null} selected={null} small />
            </Suspense>
          )}
          {f.approx && <p className="where">The pin shows the ZIP code area, not the exact address.</p>}
        </aside>
      </div>
    </div>
  );
}
