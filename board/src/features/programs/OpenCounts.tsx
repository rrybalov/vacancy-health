import type { Sex } from '../../data/types';
import { openBySex, WHO } from '../../lib/counts';
import type { Row } from '../../lib/search';
import { StatusPill } from '../../ui/StatusPill';

/** What's open in one program: a count for male and for female where they differ, otherwise Open, Full or Unknown. */
export function OpenCounts({ row, sex }: { row: Row; sex: Sex | null }) {
  const { program, availability, state } = row;
  const hasNumber = state.status === 'open' && state.open != null;
  return (
    <span className="program-open">
      {hasNumber ? (
        openBySex(program, availability, state.open, sex).map(([who, count]) => (
          <span key={who} className={`open-count ${count ? 'some' : 'none'} ${who}`}>
            {WHO[who]} <b className="num">{count || 'Full'}</b>
          </span>
        ))
      ) : (
        <StatusPill status={state.status} />
      )}
    </span>
  );
}
