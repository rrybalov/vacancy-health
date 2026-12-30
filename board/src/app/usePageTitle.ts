import { useEffect } from 'react';

const SITE = 'NextUp bed board';

/** Names the browser tab after the screen that is showing, so tabs and screen readers can tell the screens apart. */
export function usePageTitle(page: string) {
  useEffect(() => {
    document.title = `${page} · ${SITE}`;
    return () => {
      document.title = SITE;
    };
  }, [page]);
}
