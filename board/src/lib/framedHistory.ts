import type { createMemoryRouter } from 'react-router';

type Router = ReturnType<typeof createMemoryRouter>;
const TABS = ['referrals', 'activity', 'help'];

const hashFor = (path: string) => (path === '/' ? '' : `#${path.slice(1).replace('/', '-')}`);
const pathFor = (hash: string) => {
  const name = hash.slice(1);
  return name.startsWith('facility-')
    ? `/facility/${name.slice(9)}`
    : TABS.includes(name)
      ? `/${name}`
      : '/';
};
export const startPath = () => pathFor(location.hash);

/**
 * The shareable preview runs in a frame whose address only carries a plain #name, so its router lives in memory.
 * This gives every page the person opens its own entry in the browser's history, so Back and Forward work there too.
 */
export function followBrowserHistory(router: Router) {
  const visit = Math.random().toString(36).slice(2);
  let at = 0;
  let key = router.state.location.key;
  const entry = (path: string) =>
    [
      { visit, at, path },
      '',
      `${location.pathname}${location.search}${hashFor(router.state.location.pathname)}`,
    ] as const;
  const full = () => router.state.location.pathname + router.state.location.search;

  history.replaceState(...entry(full()));
  router.subscribe(({ location: next, historyAction }) => {
    if (next.key === key) return;
    key = next.key;
    if (historyAction === 'PUSH') {
      at += 1;
      history.pushState(...entry(full()));
    }
    if (historyAction === 'REPLACE') history.replaceState(...entry(full()));
  });
  addEventListener('popstate', (e) => {
    const to = e.state as { visit: string; at: number; path: string } | null;
    if (to?.visit === visit) {
      const by = to.at - at;
      at = to.at;
      if (by) router.navigate(by);
    } else router.navigate(to?.path ?? pathFor(location.hash), { replace: true }); // From before a reload, or a typed #name.
  });
}
