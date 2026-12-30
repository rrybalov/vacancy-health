import { Link } from 'react-router';

export function NotFound() {
  return (
    <p className="empty">
      There’s no page at this address. <Link to="/">Go to the board</Link>
    </p>
  );
}
