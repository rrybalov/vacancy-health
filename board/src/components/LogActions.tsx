import { useState, type FormEvent, type ReactNode } from 'react';
import { useBoard } from '../App';
import { source } from '../config';
import { LEVEL } from '../data/levels';
import type { DeclineReason, Sex, Space } from '../data/types';
import { DECLINE_REASONS, DECLINE_RULES } from '../lib/declines';
import { spacesOf } from '../lib/counts';
import type { Row } from '../lib/search';

type Mode = 'referral' | 'count' | 'decline';
const MODES: [Mode, string][] = [['referral', 'Log referral'], ['decline', 'Log decline'], ['count', 'Report a count']];

/** Shared by the board and My referrals: pick why the program said no. Two taps, and no place to type about a client. */
export function DeclineChoices({ onPick }: { onPick: (reason: DeclineReason, rule: string | null) => void }) {
  const [client, setClient] = useState(false);
  if (client) {
    return (
      <fieldset className="reasons"><legend>Which rule?</legend>
        {DECLINE_RULES.map((r) => <button key={r} type="button" className="control" onClick={() => onPick('client', r)}>{r}</button>)}
      </fieldset>
    );
  }
  return (
    <fieldset className="reasons"><legend>Why did they say no?</legend>
      {DECLINE_REASONS.map(([v, label]) => <button key={v} type="button" className="control" onClick={() => (v === 'client' ? setClient(true) : onPick(v, null))}>{label}</button>)}
    </fieldset>
  );
}

interface Props { name: string; rows: Row[]; sex: Sex | null; /** How to reach the program, shown beside the buttons that log what it said. */ children?: ReactNode }

export function LogActions({ name, rows, sex, children }: Props) {
  const { act } = useBoard();
  const [mode, setMode] = useState<Mode | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [space, setSpace] = useState<Space>(null);
  const row = rows.find((r) => r.program.id === picked) ?? rows.find((r) => r.state.status === 'open') ?? rows[0]!;
  const id = row.program.id;
  const groups = row.availability?.breakdown ?? [];
  const fields = spacesOf(row.program, row.availability);
  const usual = groups.find((g) => g.sex === sex && sex) ?? groups.find((g) => g.open > 0) ?? groups[0];
  const chosen = groups.find((g) => g.label === space) ?? usual;
  const level = LEVEL[row.program.level].name;
  const done = () => { setMode(null); setPicked(null); setSpace(null); };

  const refer = () => act(source.logReferral({ programId: id, space: chosen?.label ?? null }), `Referral logged: ${name}, ${level}.`).then(done);
  const decline = (reason: DeclineReason, rule: string | null) =>
    act(source.logDecline({ programId: id, space: chosen?.label ?? null, reason, rule }), `Decline logged: ${name}, ${level}.`).then(done);
  const report = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const counts = fields.map((s) => ({ space: s, open: Number(form.get(`n-${s ?? ''}`)) }));
    act(source.reportCount({ programId: id, counts, note: String(form.get('note') ?? '').trim() }), `Count saved: ${name}, ${level}.`).then(done);
  };

  return (
    <>
      <div className="actions">
        {children}
        {MODES.map(([m, label]) => <button key={m} type="button" className="act" aria-expanded={mode === m} aria-label={`${label}, ${name}`} onClick={() => setMode(mode === m ? null : m)}>{label}</button>)}
      </div>
      {mode && (
        <div className="log">
          <div className="log-row">
            <label className="pick">Program
              <select value={id} onChange={(e) => { setPicked(e.target.value); setSpace(null); }}>
                {rows.map((r) => <option key={r.program.id} value={r.program.id}>{LEVEL[r.program.level].name}</option>)}
              </select>
            </label>
            {mode !== 'count' && groups.length > 0 && (
              <label className="pick">Space
                <select value={chosen?.label} onChange={(e) => setSpace(e.target.value)}>{groups.map((g) => <option key={g.label}>{g.label}</option>)}</select>
              </label>
            )}
            {mode === 'referral' && <button type="button" className="button" onClick={refer}>Save referral</button>}
            {mode === 'count' && (
              <form key={id} onSubmit={report}>
                {fields.map((s) => (
                  <label className="pick" key={s}>{s ?? 'Open now'}<input name={`n-${s ?? ''}`} type="number" min={0} max={row.program.capacity ?? 200} required inputMode="numeric" /></label>
                ))}
                <label className="pick">Note<input name="note" type="text" maxLength={80} placeholder="Optional, no client details" /></label>
                <button type="submit" className="button">Save count</button>
              </form>
            )}
            <button type="button" className="link" onClick={done}>Close</button>
          </div>
          {mode === 'decline' && <DeclineChoices onPick={decline} />}
        </div>
      )}
    </>
  );
}
