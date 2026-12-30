import type { MouseEvent, ReactNode } from 'react';

/**
 * A link that only shows when the keyboard reaches it. It jumps past the controls that repeat
 * on every screen, straight to the part of the page with the given id.
 */
export function SkipLink({ to, children }: { to: string; children: ReactNode }) {
  const jump = (e: MouseEvent) => {
    const target = document.getElementById(to);
    if (!target) return;
    e.preventDefault();
    target.tabIndex = -1;
    target.focus();
    target.scrollIntoView();
  };
  return (
    <a className="skip" href={`#${to}`} onClick={jump}>
      {children}
    </a>
  );
}
