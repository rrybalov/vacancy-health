import { createBrowserRouter, createMemoryRouter, type RouteObject } from 'react-router';
import { ActivityPage } from '../features/activity/ActivityPage';
import { BoardPage } from '../features/board/BoardPage';
import { FacilityPage } from '../features/facility/FacilityPage';
import { HelpPage } from '../features/help/HelpPage';
import { ReferralsPage } from '../features/referrals/ReferralsPage';
import { followBrowserHistory, startPath } from '../lib/framedHistory';
import { App } from './App';
import { NotFound } from './NotFound';

/** Every screen and its address. App is the shell around all of them. */
const routes: RouteObject[] = [
  {
    element: <App />,
    children: [
      { path: '/', element: <BoardPage /> },
      { path: '/facility/:id', element: <FacilityPage /> },
      { path: '/referrals', element: <ReferralsPage /> },
      { path: '/activity', element: <ActivityPage /> },
      { path: '/help', element: <HelpPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];

export function createRouter() {
  if (import.meta.env.MODE !== 'preview') return createBrowserRouter(routes);
  // The shareable preview can't change the page address, so it keeps its route in memory.
  const router = createMemoryRouter(routes, { initialEntries: [startPath()] });
  followBrowserHistory(router);
  return router;
}
