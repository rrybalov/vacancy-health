import type { ReactNode } from 'react';
import type { Referral, Sex } from '../../data/types';
import { referredTo } from '../../lib/referrals';
import type { Result, Row } from '../../lib/search';
import { ProgramLine } from '../programs/ProgramLine';

interface Props {
  result: Result;
  now: number;
  sex: Sex | null;
  referrals: Referral[];
  /** The facility's total, when it belongs above the programs (wider screens). */
  total?: ReactNode;
}

/** The middle of a card: the facility's total, then a line per program. Nothing is hidden behind a "more" link. */
export function CardPrograms({ result, now, sex, referrals, total }: Props) {
  const { facility, rows, others } = result;
  const line = (row: Row) => (
    <ProgramLine
      key={row.program.id}
      facility={facility}
      row={row}
      now={now}
      sex={sex}
      referred={referredTo(referrals, row)}
    />
  );
  return (
    <div className="card-programs">
      {total}
      <ul>{rows.map(line)}</ul>
      {others.length > 0 && (
        <>
          <p className="also-here">Also here, outside your filters</p>
          <ul className="other-programs">{others.map(line)}</ul>
        </>
      )}
    </div>
  );
}
