import type { ReactNode } from 'react';
import './Detail.css';

interface Props {
  label: string;
  /** The value. Leave it empty (null, false or '') when nobody has confirmed it. */
  children: ReactNode;
  /** Small print after a known value, such as when it was listed. */
  note?: ReactNode;
}

/** Whether a value is something to show. null, false and '' mean nobody has confirmed it. */
export const isKnown = (value: unknown) => value != null && value !== false && value !== '';

/** One labeled fact inside a <dl>. Leave out the ones with no value and name them in <NotConfirmed> instead. */
export function Detail({ label, children, note }: Props) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        {children}
        {note}
      </dd>
    </div>
  );
}

/**
 * The last line of a <dl>: every fact nobody has confirmed, named once.
 * A gap is never left blank, and the same "unknown" isn't repeated down the list.
 */
export function NotConfirmed({ labels }: { labels: string[] }) {
  if (!labels.length) return null;
  return (
    <div className="not-confirmed">
      <dt>Not confirmed, ask the program</dt>
      <dd>{labels.join(' · ')}</dd>
    </div>
  );
}
