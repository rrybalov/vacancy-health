import { HELP_TOPICS } from './topics';
import './HelpPage.css';

/** What the board's words mean. The text is in ./topics.ts. */
export function HelpPage() {
  return (
    <>
      <h1 className="page-title">Help</h1>
      <dl className="help">
        {HELP_TOPICS.map(([term, meaning]) => (
          <div key={term}>
            <dt>{term}</dt>
            <dd>{meaning}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
