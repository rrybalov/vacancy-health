import { units } from '../lib/format';
import type { Result } from '../lib/search';
import { StatusPill } from './StatusPill';

/** The facility's headline: known counts only, never a zero for something nobody reported. */
export function Total({ result }: { result: Result }) {
  const { beds, intakes, status, openWithoutCount } = result;
  const main = beds || intakes;
  const words = { open: 'Has openings, no count given', unknown: 'No recent update, call to check', full: 'No open spaces' };
  return (
    <div className="total">
      {main === 0 && <p>{words[status]}</p>}
      {main > 0 && (
        <p className="num">
          <b>{main}</b> open {units(main, beds ? 'bed' : 'intake')}
          {beds > 0 && intakes > 0 && <small>+ {intakes} {units(intakes, 'intake')}</small>}
          {openWithoutCount && <small>+ others open, no count given</small>}
        </p>
      )}
      <StatusPill status={status} />
    </div>
  );
}
