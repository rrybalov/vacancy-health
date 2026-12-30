import './Logo.css';

/** Framed NextUp lockup (brand extension v3). */
export function Logo() {
  return (
    <span className="logo" role="img" aria-label="NextUp">
      <svg width="16" height="16" viewBox="0 0 44 44" aria-hidden="true">
        <rect fill="#1B6497" width="44" height="14" rx="4" />
        <rect fill="#1B6497" x="30" width="14" height="27" rx="4" />
        <rect fill="#0E7356" y="30" width="44" height="14" rx="4" />
        <rect fill="#0E7356" y="17" width="14" height="27" rx="4" />
        <circle fill="#FF9A5C" cx="22" cy="22" r="4" />
      </svg>
      <span aria-hidden="true">
        Next<i>Up</i>
      </span>
    </span>
  );
}
