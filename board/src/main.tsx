import '@fontsource-variable/manrope';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createMemoryRouter, RouterProvider } from 'react-router';
import { App } from './App';
import { county } from './config';
import { followBrowserHistory, startPath } from './lib/framedHistory';
import { ActivityPage } from './pages/ActivityPage';
import { BoardPage } from './pages/BoardPage';
import { FacilityPage } from './pages/FacilityPage';
import { HelpPage } from './pages/HelpPage';
import { NotFound } from './pages/NotFound';
import { ReferralsPage } from './pages/ReferralsPage';

const routes = [{
  element: <App />,
  children: [
    { path: '/', element: <BoardPage /> },
    { path: '/facility/:id', element: <FacilityPage /> },
    { path: '/referrals', element: <ReferralsPage /> },
    { path: '/activity', element: <ActivityPage /> },
    { path: '/help', element: <HelpPage /> },
    { path: '*', element: <NotFound /> },
  ],
}];
// The shareable preview can't change the page address, so it keeps its route in memory.
const preview = import.meta.env.MODE === 'preview';
const router = preview ? createMemoryRouter(routes, { initialEntries: [startPath()] }) : createBrowserRouter(routes);
if (preview) followBrowserHistory(router);

for (const [token, color] of Object.entries(county.colors)) document.documentElement.style.setProperty(token, color);

createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>);
