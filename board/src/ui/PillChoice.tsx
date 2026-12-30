import type { ReactNode } from 'react';
import './PillChoice.css';

/** A labeled row of pill buttons. */
export function PillGroup({
  legend,
  className,
  children,
}: {
  legend: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <fieldset className={className ? `pill-choice ${className}` : 'pill-choice'}>
      <legend>{legend}</legend>
      <div>{children}</div>
    </fieldset>
  );
}

/** One pill in a group. A pressed pill is filled in. */
export function Pill({
  pressed,
  onClick,
  children,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick}>
      {children}
    </button>
  );
}

interface Props<T extends string> {
  legend: string;
  options: [T, string][];
  value: T | null;
  onChange: (value: T | null) => void;
  /** Label for "no filter". Leave it out when one option is always on. */
  any?: string;
}

/** Pick one of a few options, or none. */
export function PillChoice<T extends string>({ legend, options, value, onChange, any }: Props<T>) {
  const all: [T | null, string][] = any ? [[null, any], ...options] : options;
  return (
    <PillGroup legend={legend}>
      {all.map(([option, label]) => (
        <Pill key={label} pressed={value === option} onClick={() => onChange(option)}>
          {label}
        </Pill>
      ))}
    </PillGroup>
  );
}
