import { Link } from 'react-router';
import { PageTitle } from '../ui/PageTitle';
import { usePageTitle } from './usePageTitle';

export function NotFound() {
  usePageTitle('Page not found');
  return (
    <>
      <PageTitle>Page not found</PageTitle>
      <p className="empty">
        There’s no page at this address. <Link to="/">Go to the board</Link>
      </p>
    </>
  );
}
