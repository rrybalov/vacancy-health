import type { Facility } from '../../data/types';
import { tel } from '../../lib/format';

/**
 * The main button on a card: call the facility. The buttons that log what it said go underneath.
 * Every card has one, so its spoken name ends with the facility (WCAG 2.4.4).
 */
export function CallButton({ facility: f }: { facility: Facility }) {
  if (!f.phone) return null;
  const call = `Call${f.phoneLabel ? ` ${f.phoneLabel}` : ''}`;
  return (
    <a className="call" href={tel(f.phone)} aria-label={`${call} ${f.phone}, ${f.name}`}>
      <span>{call}</span> {f.phone}
    </a>
  );
}
