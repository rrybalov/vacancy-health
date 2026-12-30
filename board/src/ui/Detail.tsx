import type { ReactNode } from 'react';

export const UNKNOWN = 'Unknown, ask the program';

interface Props {
  label: string;
  /** The value. Leave it empty (null, false or '') when nobody has confirmed it. */
  children: ReactNode;
  /** Small print after a known value, such as when it was listed. */
  note?: ReactNode;
}

/** One labeled fact inside a <dl>. A missing value says so instead of leaving a blank. */
export function Detail({ label, children, note }: Props) {
  const known = children != null && children !== false && children !== '';
  return (
    <div>
      <dt>{label}</dt>
      <dd className={known ? undefined : 'unknown'}>
        {known ? children : UNKNOWN}
        {known && note}
      </dd>
    </div>
  );
}
