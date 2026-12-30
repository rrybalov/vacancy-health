import { Info } from '../ui/Info';
import './SampleNotice.css';

/** Says on every screen that the counts are made up. It goes away when the board has a live source. */
export function SampleNotice() {
  return (
    <p className="sample-notice">
      Sample counts, not real
      <Info label="About the sample data">
        Facilities, addresses, phones and admission rules come from the public provider directory.
        Every open count, update time and history entry is made up so the screens can be tested.
        What you log here clears when you refresh. Don’t place anyone from this page.
      </Info>
    </p>
  );
}
