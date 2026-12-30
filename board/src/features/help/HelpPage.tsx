import { usePageTitle } from '../../app/usePageTitle';
import { PageTitle } from '../../ui/PageTitle';
import { HELP_TOPICS } from './topics';
import './HelpPage.css';

/** What the board's words mean. The text is in ./topics.ts. */
export function HelpPage() {
  usePageTitle('Help');
  return (
    <>
      <PageTitle>Help</PageTitle>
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
