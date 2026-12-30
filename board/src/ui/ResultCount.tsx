import type { ReactNode } from 'react';
import './ResultCount.css';

/**
 * The line that says how many results there are. Screen readers hear it when it changes.
 * It can hold the keyboard (tabIndex -1), for when the control someone just used is gone.
 */
export function ResultCount({ children }: { children: ReactNode }) {
  return (
    <p className="results-total" role="status" tabIndex={-1}>
      {children}
    </p>
  );
}
