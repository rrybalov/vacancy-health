import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { usePopover } from './usePopover';
import './Info.css';

/** Space kept between the panel and the edge of the screen. */
const MARGIN = 12;

/** Help stays behind an "i" so the screen itself can stay short. */
export function Info({ label, children }: { label: string; children: ReactNode }) {
  const { open, setOpen, ref } = usePopover<HTMLSpanElement>();
  const panel = useRef<HTMLSpanElement>(null);

  // The panel opens under the "i" and slides left as far as it must to stay on the screen.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    el.style.left = '0px';
    const { left, width } = el.getBoundingClientRect();
    const room = document.documentElement.clientWidth;
    const best = Math.max(MARGIN, Math.min(left, room - MARGIN - width));
    el.style.left = `${best - left}px`;
  }, [open]);

  return (
    <span className="info" ref={ref}>
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="8.6" />
          <path d="M10 9.4v4.9M10 5.9v.1" />
        </svg>
      </button>
      {open && (
        <span className="info-panel" role="note" ref={panel}>
          {children}
        </span>
      )}
    </span>
  );
}
