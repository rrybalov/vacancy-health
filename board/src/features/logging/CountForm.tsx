import type { FormEvent } from 'react';
import type { Space } from '../../data/types';
import { Field } from '../../ui/Field';

interface Props {
  /** One number is asked for each, such as Male and Female. [null] asks for a single total. */
  spaces: Space[];
  /** The most the program could have open. */
  max: number;
  onSave: (counts: { space: Space; open: number }[], note: string) => void;
}

/** A count heard by phone. The program's own next update replaces it. */
export function CountForm({ spaces, max, onSave }: Props) {
  const inputName = (space: Space) => `n-${space ?? ''}`;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const counts = spaces.map((space) => ({ space, open: Number(form.get(inputName(space))) }));
    onSave(counts, String(form.get('note') ?? '').trim());
  };
  return (
    <form onSubmit={submit}>
      {spaces.map((space) => (
        <Field key={space} label={space ?? 'Open now'}>
          <input
            name={inputName(space)}
            type="number"
            min={0}
            max={max}
            required
            inputMode="numeric"
          />
        </Field>
      ))}
      <Field label="Note">
        <input name="note" type="text" maxLength={80} placeholder="Optional, no client details" />
      </Field>
      <button type="submit" className="button">
        Save count
      </button>
    </form>
  );
}
