import '@fontsource-variable/manrope';
import './styles.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, createMemoryRouter, RouterProvider } from 'react-router';
import { App } from './App';
import { BoardPage } from './pages/BoardPage';
import { FacilityPage } from './pages/FacilityPage';
import { NotFound } from './pages/NotFound';

const routes = [{
  element: <App />,
  children: [
    { path: '/', element: <BoardPage /> },
    { path: '/facility/:id', element: <FacilityPage /> },
    { path: '*', element: <NotFound /> },
  ],
}];
// The shareable preview can't change the page address, so it keeps its route in memory.
const router = import.meta.env.MODE === 'preview' ? createMemoryRouter(routes) : createBrowserRouter(routes);

createRoot(document.getElementById('root')!).render(<StrictMode><RouterProvider router={router} /></StrictMode>);
