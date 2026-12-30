import { units } from '../lib/format';
import type { Result } from '../lib/search';
import { StatusPill } from './StatusPill';

/** The facility's headline: known counts only, never a zero for something nobody reported. */
export function Total({ result }: { result: Result }) {
  const { beds, intakes, status, openWithoutCount } = result;
  const main = beds || intakes;
  if (!main) return <div className="total"><StatusPill status={status} />{status === 'open' && <small>no count</small>}</div>;
  return (
    <div className="total">
      <span className="lead"><b className="num">{main}</b> {units(main, beds ? 'bed' : 'intake')} open</span>
      {beds > 0 && intakes > 0 && <small>{intakes} {units(intakes, 'intake')} open</small>}
      {openWithoutCount && <small title="Some programs said they have openings but gave no number">+ uncounted</small>}
    </div>
  );
}
