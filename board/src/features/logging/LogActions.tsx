import { useState, type ReactNode } from 'react';
import type { Sex } from '../../data/types';
import type { Row } from '../../lib/search';
import { LogForm, type LogMode } from './LogForm';
import './LogActions.css';

const MODES: [LogMode, string][] = [
  ['referral', 'Log referral'],
  ['decline', 'Log decline'],
  ['count', 'Report a count'],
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

/** Contact links and the three log buttons in one row. Pressing a button opens its small form underneath. */
export function LogActions({ name, rows, sex, children }: Props) {
  const [mode, setMode] = useState<LogMode | null>(null);
  return (
    <>
      <div className="actions">
        {children}
        {MODES.map(([value, label]) => (
          <button
            key={value}
            type="button"
            className="log-button"
            aria-expanded={mode === value}
            aria-label={`${label}, ${name}`}
            onClick={() => setMode(mode === value ? null : value)}
          >
            {label}
          </button>
        ))}
      </div>
      {mode && (
        <LogForm mode={mode} name={name} rows={rows} sex={sex} onDone={() => setMode(null)} />
      )}
    </>
  );
}
