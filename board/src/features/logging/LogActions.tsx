import { useRef, useState, type ReactNode } from 'react';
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
 * Pressing a button opens its small form underneath.
 */
export function LogActions({ name, rows, sex, children }: Props) {
  const [mode, setMode] = useState<LogMode | null>(null);
  // When a form closes, the keyboard goes back to the button that opened it.
  const buttons = useRef<Partial<Record<LogMode, HTMLButtonElement | null>>>({});
  const close = () => {
    if (mode) buttons.current[mode]?.focus();
    setMode(null);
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
    </>
  );
}
