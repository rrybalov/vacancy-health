import type { Facility, Program } from '../../data/types';
import { admissionRules } from '../../lib/rules';
import { Detail } from '../../ui/Detail';
import './AdmissionRules.css';

/** Every admission rule for one program. A rule nobody has confirmed says so. */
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
          note={rule.confirmed && <small>{rule.confirmed}</small>}
        >
          {rule.value}
        </Detail>
      ))}
    </dl>
  );
}
