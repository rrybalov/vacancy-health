import '@fontsource-variable/manrope';
import './styles/tokens.css';
import './styles/base.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { createRouter } from './app/router';
import { county } from './config';

// A county can override any color token from styles/tokens.css.
for (const [token, color] of Object.entries(county.colors)) {
  document.documentElement.style.setProperty(token, color);
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={createRouter()} />
  </StrictMode>,
);
