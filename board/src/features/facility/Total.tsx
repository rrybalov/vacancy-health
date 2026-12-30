import type { Sex } from '../../data/types';
import type { Result } from '../../lib/search';
import { headlineFigures } from '../../lib/totals';
import { StatusPill } from '../../ui/StatusPill';
import './Total.css';

const NO_FIGURES = {
  open: 'Has openings, no count given',
  unknown: 'No recent update, call to check',
  full: 'No open spaces',
};

/** The facility's headline: "10 male beds  19 female beds", or a status in words when there is no number to give. */
export function Total({ result, sex }: { result: Result; sex: Sex | null }) {
  const { status, openWithoutCount } = result;
  const figures = headlineFigures(result, sex);

  if (status !== 'open' || !figures.length) {
    return (
      <div className={`total ${status}`}>
        <StatusPill status={status} />
        <p>{NO_FIGURES[status]}</p>
      </div>
    );
  }
  return (
    <div className="total">
      {figures.map(({ label, count }) => (
        <p key={label} className={count ? 'num' : 'num zero'}>
          <b>{count}</b> {label}
        </p>
      ))}
      {openWithoutCount && <small>+ others open, no count given</small>}
    </div>
  );
}
