import { useEffect, useRef, type ReactNode } from 'react';
import './Choices.css';

interface Props {
  /** The question being asked. */
  legend: string;
  /** Move the keyboard to the first answer. For a follow-up question that replaces the one just answered. */
  takeFocus?: boolean;
  /** The answers, as buttons. */
  children: ReactNode;
}

/** One question with a few buttons to answer it. There is nowhere to type. */
export function Choices({ legend, takeFocus = false, children }: Props) {
  const ref = useRef<HTMLFieldSetElement>(null);
  useEffect(() => {
    if (takeFocus) ref.current?.querySelector('button')?.focus();
  }, [takeFocus]);
  return (
    <fieldset className="choices" ref={ref}>
      <legend>{legend}</legend>
      {children}
    </fieldset>
  );
}
