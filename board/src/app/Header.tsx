import { Link, NavLink } from 'react-router';
import { county } from '../config';
import { PHONE, useMediaQuery } from '../lib/useMediaQuery';
import { Logo } from '../ui/Logo';
import { SampleNotice } from './SampleNotice';
import './Header.css';

/** What a Referrer sees. My programs and Admin join when those roles are built. */
const TABS = [
  { to: '/', label: 'Board' },
  { to: '/activity', label: 'Activity' },
  { to: '/referrals', label: 'Referrals' },
  { to: '/help', label: 'Help' },
];

/**
 * The NextUp logo and "Bed Board", with the county's logo underneath.
 * The tabs are on the right with the sample-data notice under them. On a phone the notice moves up beside
 * the county's logo, so the tabs come last.
 */
export function Header({ sample }: { sample: boolean }) {
  const phone = useMediaQuery(PHONE);
  const notice = sample && <SampleNotice />;
  return (
    <header className="site-header">
      <div className="wrap site-header-row">
        <Link to="/" className="brand">
          <Logo /> <span>Bed Board</span>
          <span className="sr">, home</span>
        </Link>
        <p className="county">
          {county.logo ? (
            <img src={import.meta.env.BASE_URL + county.logo} alt={county.name} height="22" />
          ) : (
            county.name
          )}
        </p>
        {phone && notice}
        <nav aria-label="Main">
          {TABS.map((tab) => (
            <NavLink key={tab.to} to={tab.to} end>
              {tab.label}
            </NavLink>
          ))}
        </nav>
        {!phone && notice}
      </div>
    </header>
  );
}
