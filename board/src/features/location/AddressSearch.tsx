import { useCallback, useEffect, useId, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { Place } from '../../lib/place';
import { PHONE, useMediaQuery } from '../../lib/useMediaQuery';
import { browserLocation } from './browserLocation';
import { useAddressMatches } from './useAddressMatches';
import '../../ui/popover.css';
import './AddressSearch.css';

interface Props {
  /** Returns false when the ZIP code isn't in Pennsylvania. */
  onZip: (zip: string) => boolean;
  onPlace: (place: Place) => void;
  /** Says what went wrong, or '' to clear it. The parent shows it under the box. */
  onNote: (text: string) => void;
}

/** One box that takes a street address or a ZIP code, with suggestions as you type, plus "Use my location". */
export function AddressSearch({ onZip, onPlace, onNote }: Props) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  // Which suggestion the arrow keys are on. -1 is none.
  const [active, setActive] = useState(-1);
  // What was typed found nothing. Screen readers hear the box is invalid, and why from the note under it.
  const [invalid, setInvalid] = useState(false);
  const problem = (text: string) => {
    setInvalid(true);
    onNote(text);
  };
  const listId = useId();
  // A shorter hint on a phone, so the box, Set and "Use my location" share one row and the hint still fits.
  const hint = useMediaQuery(PHONE) ? 'Address, ZIP' : 'Address or ZIP code';

  const loadFailed = useCallback(
    () => onNote('Address search didn’t load. Use a ZIP code.'),
    [onNote],
  );
  const { typed, matches, load, bestMatch } = useAddressMatches(text, loadFailed);
  useEffect(() => setActive(-1), [typed]);
  const showing = open && matches.length > 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (/^\d{5}$/.test(value)) {
      if (!onZip(value)) problem('That ZIP code isn’t in Pennsylvania.');
      return;
    }
    const pick = matches[Math.max(active, 0)] ?? (await bestMatch(value));
    if (pick) onPlace(pick);
    else if (value)
      problem('No match in or near Allegheny County. Check the street name, or use a ZIP code.');
    else problem('Enter an address or ZIP code.');
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(false);
    if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !matches.length) return;
    e.preventDefault();
    setOpen(true);
    const step = e.key === 'ArrowDown' ? 1 : -1;
    setActive((active + step + matches.length) % matches.length);
  };

  const useMyLocation = () => {
    onNote('Finding your location.');
    browserLocation().then(
      (point) => {
        onNote('');
        onPlace({ ...point, label: 'your location' });
      },
      (problem: Error) => onNote(problem.message),
    );
  };

  return (
    <form className="address-search" onSubmit={submit}>
      <div className="picker" onBlur={() => setOpen(false)}>
        <input
          id="place"
          type="text"
          autoComplete="off"
          value={text}
          placeholder={hint}
          aria-label="Address or ZIP code"
          role="combobox"
          aria-expanded={showing}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-describedby="place-note"
          aria-invalid={invalid || undefined}
          aria-activedescendant={showing && active >= 0 ? `${listId}-${active}` : undefined}
          onFocus={() => {
            load();
            setOpen(true);
          }}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            setText(e.target.value);
            setInvalid(false);
            onNote('');
            setOpen(true);
          }}
        />
        <ul
          className="panel suggestions"
          id={listId}
          role="listbox"
          aria-label="Matching addresses"
          hidden={!showing}
        >
          {matches.map((match, i) => (
            <li
              key={match.label}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              // Pointer down, not click: the box's blur would close the list before a click lands.
              onPointerDown={(e) => {
                e.preventDefault();
                onPlace(match);
              }}
            >
              {match.label}
            </li>
          ))}
        </ul>
      </div>
      <button type="submit" className="control">
        Set
      </button>
      <button type="button" className="link" onClick={useMyLocation}>
        Use my location
      </button>
    </form>
  );
}
