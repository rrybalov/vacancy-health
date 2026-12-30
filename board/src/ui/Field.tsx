import type { ReactNode } from 'react';
import './Field.css';

interface Props {
  label: ReactNode;
  /** Sits in a toolbar beside other controls, instead of a form. */
  inline?: boolean;
  /** The select or input being labeled. */
  children: ReactNode;
}

/** A small label with its select or input. */
export function Field({ label, inline, children }: Props) {
  return (
    <label className={inline ? 'inline-field' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
    </label>
  );
}
