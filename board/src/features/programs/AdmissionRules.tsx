import type { Facility, Program } from '../../data/types';
import { admissionRules } from '../../lib/rules';
import { Detail, NotConfirmed } from '../../ui/Detail';
import './AdmissionRules.css';

/**
 * Who one program takes. What is known comes first, each fact with where it comes from.
 * Everything nobody has confirmed is named in one line at the end, so a fact is never left blank
 * and the same "unknown" isn't repeated down the list.
 */
export function AdmissionRules({
  facility,
  program,
  id,
}: {
  facility: Facility;
  program: Program;
  id: string;
}) {
  const rules = admissionRules(facility, program);
  const known = rules.filter((rule) => rule.value);
  const unknown = rules.filter((rule) => !rule.value);
  return (
    <dl className="admission-rules" id={id}>
      {known.map((rule) => (
        <Detail
          key={rule.label}
          label={rule.label}
          note={rule.source && <small>{rule.source}</small>}
        >
          {rule.value}
        </Detail>
      ))}
      <NotConfirmed labels={unknown.map((rule) => rule.label)} />
    </dl>
  );
}
