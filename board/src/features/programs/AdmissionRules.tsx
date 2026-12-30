import type { Facility, Program } from '../../data/types';
import { admissionRules } from '../../lib/rules';
import { Detail } from '../../ui/Detail';
import './AdmissionRules.css';

/** Who one program takes: every admission rule, each with where it comes from. A rule nobody has confirmed says so. */
export function AdmissionRules({
  facility,
  program,
  id,
}: {
  facility: Facility;
  program: Program;
  id: string;
}) {
  return (
    <dl className="admission-rules" id={id}>
      {admissionRules(facility, program).map((rule) => (
        <Detail
          key={rule.label}
          label={rule.label}
          note={rule.source && <small>{rule.source}</small>}
        >
          {rule.value}
        </Detail>
      ))}
    </dl>
  );
}
