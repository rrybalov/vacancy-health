import './PossibleMatches.css';

/** The line between the places that confirmed they fit and the ones that might. */
export function PossibleMatches({ count }: { count: number }) {
  return (
    <div className="possible-matches">
      <h2>
        {count} possible {count === 1 ? 'match' : 'matches'}
      </h2>
      <p>Not confirmed for everything you picked. Each one says what to ask about.</p>
    </div>
  );
}
