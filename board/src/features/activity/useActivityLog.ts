import { useEffect, useState } from 'react';
import { useBoard } from '../../app/BoardContext';
import { source } from '../../config';
import type { Change } from '../../data/types';

/** Every change to a count, newest first. null while it loads. Refreshes after something is logged. */
export function useActivityLog(): Change[] | null {
  const { board } = useBoard();
  const [log, setLog] = useState<Change[] | null>(null);
  useEffect(() => {
    let current = true;
    source.getActivity().then(
      (changes) => current && setLog(changes),
      () => current && setLog([]),
    );
    return () => {
      current = false;
    };
  }, [board]);
  return log;
}
