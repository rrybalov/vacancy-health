import { useState } from 'react';
import { useBoard } from '../../app/BoardContext';
import { resumeSearch, takeSearchTime } from '../../app/useSearchClock';
import { source } from '../../config';
import { LEVEL } from '../../data/levels';
import type { DeclineReason, Sex, Space } from '../../data/types';
import { spacesOf } from '../../lib/counts';
import type { Row } from '../../lib/search';
import { Field } from '../../ui/Field';
import { CountForm } from './CountForm';
import { DeclineChoices } from './DeclineChoices';
import { LogPanel } from './LogPanel';
import './LogForm.css';

export type LogMode = 'referral' | 'count' | 'decline';

const REFERRALS = { to: '/referrals', label: 'Referrals' };

interface Props {
  mode: LogMode;
  name: string;
  rows: Row[];
  sex: Sex | null;
  /** Called after a save, or when the person closes the form. */
  onDone: () => void;
}

/**
 * The form for logging a referral, a decline, or a count heard by phone.
 * It never has a place to type anything about a client.
 */
export function LogForm({ mode, name, rows, sex, onDone }: Props) {
  const { act } = useBoard();
  const [pickedProgram, setPickedProgram] = useState<string | null>(null);
  const [pickedSpace, setPickedSpace] = useState<Space>(null);

  // Starts on the first program with room, since that is the likely one.
  const row =
    rows.find((r) => r.program.id === pickedProgram) ??
    rows.find((r) => r.state.status === 'open') ??
    rows[0]!;
  const programId = row.program.id;
  const level = LEVEL[row.program.level].name;

  // The spaces inside the program, such as Male and Female. Starts on the one that fits the search.
  const groups = row.availability?.breakdown ?? [];
  const usual =
    groups.find((g) => g.sex === sex && sex) ?? groups.find((g) => g.open > 0) ?? groups[0];
  const group = groups.find((g) => g.label === pickedSpace) ?? usual;
  const space = group?.label ?? null;

  // Each save says what it was and offers Undo, since these are logged in the middle of a call.
  // The message goes away after a few seconds, so the card keeps a line with its own Undo.
  const where = `${name}, ${level}.`;
  const onCard = (what: string) => ({ programId, text: `${what}: ${level}.` });
  const logReferral = () =>
    act(
      source.logReferral({ programId, space, searchMs: takeSearchTime() }),
      `Referral logged: ${where}`,
      {
        link: REFERRALS,
        undone: `Referral taken back: ${where}`,
        // Taking the referral back means the search for a place isn't over, so its clock carries on.
        onUndo: resumeSearch,
        card: onCard('Referral logged'),
      },
    ).then(onDone);
  const logDecline = (reason: DeclineReason, rule: string | null) =>
    act(source.logDecline({ programId, space, reason, rule }), `Decline logged: ${where}`, {
      undone: `Decline taken back: ${where}`,
      card: onCard('Decline logged'),
    }).then(onDone);
  const reportCount = (counts: { space: Space; open: number }[], note: string) =>
    act(source.reportCount({ programId, counts, note }), `Count saved: ${where}`, {
      undone: `Count taken back: ${where}`,
      card: onCard('Count saved'),
    }).then(onDone);

  return (
    <LogPanel>
      <div className="log-row">
        <Field label="Program">
          <select
            value={programId}
            onChange={(e) => {
              setPickedProgram(e.target.value);
              setPickedSpace(null);
            }}
          >
            {rows.map((r) => (
              <option key={r.program.id} value={r.program.id}>
                {LEVEL[r.program.level].name}
              </option>
            ))}
          </select>
        </Field>
        {mode !== 'count' && groups.length > 0 && (
          <Field label="Space">
            <select value={group?.label} onChange={(e) => setPickedSpace(e.target.value)}>
              {groups.map((g) => (
                <option key={g.label}>{g.label}</option>
              ))}
            </select>
          </Field>
        )}
        {mode === 'referral' && (
          <button type="button" className="button" onClick={logReferral}>
            Save referral
          </button>
        )}
        {mode === 'count' && (
          <CountForm
            key={programId}
            spaces={spacesOf(row.program, row.availability)}
            max={row.program.capacity ?? 200}
            onSave={reportCount}
          />
        )}
        <button type="button" className="link" onClick={onDone}>
          Close
        </button>
      </div>
      {mode === 'decline' && <DeclineChoices onPick={logDecline} />}
    </LogPanel>
  );
}
