import type { Status } from '../lib/status';

const WORD: Record<Status, string> = { open: 'Open', full: 'Full', unknown: 'Unknown' };
export const StatusPill = ({ status }: { status: Status }) => <span className={`pill ${status}`}>{WORD[status]}</span>;
