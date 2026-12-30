import { Link, NavLink } from 'react-router';
import { county } from '../config';
import { Logo } from '../ui/Logo';
import './Header.css';

/** What a Referrer sees. My programs and Admin join when those roles are built. */
const TABS = [
  { to: '/', label: 'Board' },
  { to: '/referrals', label: 'My referrals' },
  { to: '/help', label: 'Help' },
];

/** The county is the main brand, with NextUp beside it. */
export function Header() {
  return (
    <header className="site-header">
      <div className="wrap site-header-row">
        <Link to="/" className="brand" aria-label={`${county.name} NextUp bed board, home`}>
          {county.logo ? (
            <img src={import.meta.env.BASE_URL + county.logo} alt={county.name} height="32" />
          ) : (
            <span className="county">{county.name}</span>
          )}
          <Logo />
        </Link>
        <nav aria-label="Main">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end>
              {tab.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}
