import type { ReactNode } from 'react';
import './LogPanel.css';

/** The pale box that a logging form opens in. */
export function LogPanel({ children }: { children: ReactNode }) {
  return <div className="log-panel">{children}</div>;
}
