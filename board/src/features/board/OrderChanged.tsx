import './OrderChanged.css';

interface Props {
  /** A count changed, so the cards on screen are no longer what the search would list, or not in that order. */
  moved: boolean;
  onResort: () => void;
}

/**
 * Cards never move by themselves, because someone may be reading one or logging on it.
 * When a count changes and the list no longer matches the search, this line says so and runs the search
 * again when asked. It says what happened, not "out of date", which on a bed board reads as stale counts.
 * Screen readers hear it appear.
 */
export function OrderChanged({ moved, onResort }: Props) {
  const resort = () => {
    onResort();
    // The button goes away, so the keyboard moves to the result count, as it does after "Clear all".
    document.querySelector<HTMLElement>('.results-total')?.focus();
  };
  return (
    <p className="order-changed" role="status">
      {moved && (
        <>
          The board has changed since this search.
          <button type="button" className="link" onClick={resort}>
            Update list
          </button>
        </>
      )}
    </p>
  );
}
