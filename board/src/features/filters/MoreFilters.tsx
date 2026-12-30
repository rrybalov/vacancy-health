import type { ReactNode } from 'react';
import { type Filters, OPTIONS } from '../../lib/filters';
import { toggled } from '../../lib/list';
import { Check, CheckGroup } from '../../ui/CheckGroup';
import { PillChoice } from '../../ui/PillChoice';

interface Props {
  filters: Filters;
  /** Changes only the filters passed in. */
  onChange: (change: Partial<Filters>) => void;
  /** Filters that come first in the panel. On a phone, the level of care and facility dropdowns. */
  children?: ReactNode;
}

/** The second tier of filters, opened by the "More filters" link. */
export function MoreFilters({ filters, onChange, children }: Props) {
  return (
    <div className="more-filters" id="more-filters">
      {children}
      <PillChoice
        any="Any"
        legend="Age"
        options={OPTIONS.age}
        value={filters.age}
        onChange={(age) => onChange({ age })}
      />
      <PillChoice
        any="Any"
        legend="Insurance or payment"
        options={OPTIONS.payer}
        value={filters.payer}
        onChange={(payer) => onChange({ payer })}
      />
      <PillChoice
        any="Any"
        legend="MOUD needed"
        options={OPTIONS.moud}
        value={filters.moud}
        onChange={(moud) => onChange({ moud })}
      />
      <PillChoice
        any="Any"
        legend="Language"
        options={OPTIONS.language}
        value={filters.language}
        onChange={(language) => onChange({ language })}
      />
      <PillChoice
        legend="Out-of-county sites"
        options={OPTIONS.outside}
        value={filters.outside}
        onChange={(outside) => onChange({ outside: outside ?? 'beds' })}
      />
      <CheckGroup legend="Population">
        {OPTIONS.pops.map(([value, label]) => (
          <Check
            key={value}
            checked={filters.pops.includes(value)}
            onChange={() => onChange({ pops: toggled(filters.pops, value) })}
          >
            {label}
          </Check>
        ))}
      </CheckGroup>
      <CheckGroup legend="Justice involvement">
        {OPTIONS.justice.map(([value, label]) => (
          <Check
            key={value}
            checked={filters.justice.includes(value)}
            onChange={() => onChange({ justice: toggled(filters.justice, value) })}
          >
            {label}
          </Check>
        ))}
      </CheckGroup>
      <CheckGroup legend="Travel">
        <Check checked={filters.transport} onChange={(transport) => onChange({ transport })}>
          Program offers transport
        </Check>
      </CheckGroup>
    </div>
  );
}
