import type { ReactNode } from 'react';
import { usePopover } from './usePopover';
import './Info.css';

/** Help stays behind an "i" so the screen itself can stay short. */
export function Info({ label, children }: { label: string; children: ReactNode }) {
  const { open, setOpen, ref } = usePopover<HTMLSpanElement>();
  return (
    <span className="info" ref={ref}>
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">i</span>
      </button>
      {open && (
        <span className="info-panel" role="note">
          {children}
        </span>
      )}
    </span>
  );
}
