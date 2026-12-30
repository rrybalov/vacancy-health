import type { ReactNode } from 'react';
import './ResultCount.css';

/** The line that says how many results there are. Screen readers hear it when it changes. */
export function ResultCount({ children }: { children: ReactNode }) {
  return (
    <p className="results-total" role="status">
      {children}
    </p>
  );
}
