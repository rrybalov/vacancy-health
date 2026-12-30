import type { Status } from '../lib/status';
import './StatusPill.css';

const WORD: Record<Status, string> = { open: 'Open', full: 'Full', unknown: 'Unknown' };

/** Open, Full or Unknown, always in words as well as color. */
export function StatusPill({ status }: { status: Status }) {
  return <span className={`pill ${status}`}>{WORD[status]}</span>;
}
