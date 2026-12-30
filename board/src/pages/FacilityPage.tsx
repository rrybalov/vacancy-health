import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { useBoard } from '../App';
import { Info } from '../components/Info';
import { LogActions } from '../components/LogActions';
import { ProgramLine } from '../components/ProgramLine';
import { Total } from '../components/Total';
import { WhoTheyTake } from '../components/WhoTheyTake';
import { county, source } from '../config';
import { LEVEL } from '../data/levels';
import type { Change } from '../data/types';
import { NO_FILTERS } from '../lib/filters';
import { ago, exactTime, mapsLink, SOURCE_LABEL, tel, website } from '../lib/format';
import { referredTo } from '../lib/referrals';
import { facilityRows, summarize } from '../lib/search';

const BoardMap = lazy(() => import('../components/BoardMap'));
export function FacilityPage() {
  const { id } = useParams();
  const { board, now } = useBoard();
  const back = (useLocation().state as { back?: string } | null)?.back;
  const [history, setHistory] = useState<Change[] | null>(null);
  const f = board.facilities.find((x) => x.id === id);

  useEffect(() => {
    let live = true;
    source.getActivity().then((log) => { if (live) setHistory(log.filter((c) => f?.programs.some((p) => p.id === c.programId)).slice(0, 5)); }, () => { if (live) setHistory([]); });
    return () => { live = false; };
  }, [f, board]);
  const result = useMemo(() => f && summarize(f, facilityRows(board, f, now, NO_FILTERS), [], null), [board, f, now]);
  const pins = useMemo(() => (result ? [result] : []), [result]);

  if (!f || !result) return <p className="empty">This facility isn’t on the board. <Link to="/">Go to the board</Link></p>;
  const place = [f.street, f.city, f.zip && `PA ${f.zip}`].filter(Boolean).join(', ');

  return (
    <div className="facility">
      <Link className="back" to={{ pathname: '/', search: back ? `?${back}` : '' }} onClick={(e) => { if (back != null && !e.metaKey && !e.ctrlKey) { e.preventDefault(); window.history.back(); } }}>Back to the board</Link>
      <header>
        <div>
          <h1>{f.name}</h1>
          {f.org !== f.name && <p className="org">{f.org}</p>}
          {f.outOfCounty && <p className="tags"><span className="tag">Out of county</span></p>}
        </div>
        <Total result={result} sex={null} />
      </header>

      <div className="columns">
        <div>
          <section>
            <h2>Openings and admission rules <Info label="Where these rules come from">Select a program to see its admission rules. They come from the public provider directory, with the date it was read. A rule nobody has confirmed says so.</Info></h2>
            <ul className="lines">{result.rows.map((r, i) => <ProgramLine key={r.program.id} facility={f} row={r} now={now} sex={null} referred={referredTo(board.referrals, r)} startOpen={i === 0} />)}</ul>
          </section>

          <section>
            <h2>Who they take</h2>
            <WhoTheyTake facility={f} programs={result.rows.map((r) => r.program)} />
            {f.kind === 'treatment' && <p className="where">Requires and Takes come from the standard LOCA criteria for each level. This program may have its own rules, so ask.</p>}
          </section>

          <section>
            <h2>Update history</h2>
            {history && history.length > 0 && (
              <ol className="history">
                {history.map((c) => {
                  const p = f.programs.find((x) => x.id === c.programId)!;
                  return (
                    <li key={c.id}>
                      <p><b>{LEVEL[p.level].name}</b>: {c.from} to <b>{c.to}</b>{c.note && ` (${c.note})`}</p>
                      <p className="where" title={exactTime(c.at)}>{ago(c.at, now)}, {c.source === 'caseworker' ? c.by : `${SOURCE_LABEL[c.source]}, ${c.by}`}</p>
                    </li>
                  );
                })}
              </ol>
            )}
            {history && history.length > 0 && <Link className="link" to={`/activity?facility=${f.id}`}>Full activity log</Link>}
            {history?.length === 0 && <p className="where">No updates yet. Call to ask what’s open.</p>}
          </section>
        </div>

        <aside>
          <section className="contact-card">
            <h2>Contact and log</h2>
            {f.phone && <a className="button" href={tel(f.phone)}>Call {f.phoneLabel ? `${f.phoneLabel} ` : ''}{f.phone}</a>}
            {f.website && <a href={website(f.website)} target="_blank" rel="noreferrer">Open the website</a>}
            <LogActions name={f.name} rows={result.rows} sex={null} />
            {f.kind === 'shelter' && <p>For families, or to check shelter vacancies, call Allegheny Link at <a href={tel(county.linkPhone)}>{county.linkPhone}</a>.</p>}
            <dl>
              <div><dt>Address</dt><dd>{f.street ? <a href={mapsLink(place)} target="_blank" rel="noreferrer">{place}</a> : 'Not listed'}</dd></div>
              <div><dt>Referral</dt><dd>{f.programs.find((p) => p.how)?.how ?? (f.programs.some((p) => p.loca) ? 'Get a level of care assessment (LOCA), then call admissions.' : 'Call admissions.')}</dd></div>
              <div><dt>Email</dt><dd className={f.email ? '' : 'unknown'}>{f.email ? <a href={`mailto:${f.email}`}>{f.email}</a> : 'Unknown, ask the program'}</dd></div>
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
