import { useRef, useState, type ReactNode } from 'react';
import { useBoard } from '../../app/BoardContext';
import type { Sex } from '../../data/types';
import type { Row } from '../../lib/search';
import { LogForm, type LogMode } from './LogForm';
import './LogActions.css';

/** Each button's label in two parts. A phone shows "Log" once, in front of the row, then only the second part. */
const MODES: [LogMode, string, string][] = [
  ['referral', 'Log', 'referral'],
  ['decline', 'Log', 'decline'],
  ['count', 'Report a', 'count'],
];

interface Props {
  /** The facility's name, for button labels and the confirmation message. */
  name: string;
  /** The programs something can be logged for. */
  rows: Row[];
  sex: Sex | null;
  /** How to reach the facility (call, email, website), shown beside the buttons that log what it said. */
  children?: ReactNode;
}

/**
 * Contact links and the three log buttons in one row (two on a phone: contact, then logging).
 * Pressing a button opens its small form underneath. After a save, a line with Undo takes the form's place
 * and stays until the next change is saved.
 */
export function LogActions({ name, rows, sex, children }: Props) {
  const { lastSave } = useBoard();
  const [mode, setMode] = useState<LogMode | null>(null);
  // When a form closes, the keyboard goes back to the button that opened it.
  const buttons = useRef<Partial<Record<LogMode, HTMLButtonElement | null>>>({});
  const lastMode = useRef<LogMode>('referral');
  const close = () => {
    if (mode) {
      buttons.current[mode]?.focus();
      lastMode.current = mode;
    }
    setMode(null);
  };

  // What was just logged for one of this facility's programs.
  const saved = lastSave && rows.some((r) => r.program.id === lastSave.programId) ? lastSave : null;
  // Undo takes its own button away, so the keyboard goes to the log button it came from.
  const undo = () => {
    saved?.undo();
    buttons.current[lastMode.current]?.focus();
  };
  return (
    <>
      <div className="actions">
        {children}
        <div className="log-buttons">
          <span className="log-lead" aria-hidden="true">
            Log
          </span>
          {MODES.map(([value, verb, what]) => (
            <button
              key={value}
              ref={(button) => {
                buttons.current[value] = button;
              }}
              type="button"
              className="log-button"
              aria-expanded={mode === value}
              aria-label={`${verb} ${what}, ${name}`}
              onClick={() => setMode(mode === value ? null : value)}
            >
              <span className="log-verb">{verb} </span>
              {what}
            </button>
          ))}
        </div>
      </div>
      {mode && <LogForm mode={mode} name={name} rows={rows} sex={sex} onDone={close} />}
      {saved && !mode && (
        <p className="log-saved">
          {saved.text}
          <button type="button" className="link" aria-label={`Undo, ${name}`} onClick={undo}>
            Undo
          </button>
        </p>
      )}
    </>
  );
}
