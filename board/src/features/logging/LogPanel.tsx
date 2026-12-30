import type { ReactNode } from 'react';
import './LogPanel.css';

/** The pale box that a logging form opens in. `id` lets the button that opens it point at it. */
export function LogPanel({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div className="log-panel" id={id}>
      {children}
    </div>
  );
}
