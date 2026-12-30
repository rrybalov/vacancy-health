import { lazy } from 'react';
import './map.css';

/**
 * The map and its library are big, so they load only when someone opens a map.
 * Wrap this in <Suspense> with a `.map` box as the fallback.
 */
export const BoardMap = lazy(() => import('./BoardMap'));
