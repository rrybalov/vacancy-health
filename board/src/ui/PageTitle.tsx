import type { ReactNode } from 'react';

interface Props {
  /** The page's name. */
  children: ReactNode;
  /** An <Info> to show beside it. It sits outside the heading, so a screen reader hears only the name. */
  info?: ReactNode;
}

/** The heading at the top of a page. Its look is .page-title in styles/base.css. */
export function PageTitle({ children, info }: Props) {
  return (
    <div className="page-title">
      <h1>{children}</h1>
      {info}
    </div>
  );
}
