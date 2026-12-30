import { sampleSource } from './data/sample';
import type { BoardSource } from './data/types';

/** Swap this for the live source when the back end is ready. */
export const source: BoardSource = sampleSource;

/** Co-branding is per county: the next county changes this, not the code. */
export const county = {
  name: 'Allegheny County',
  /** Path under public/. Set it to null to show the name instead. */
  logo: 'county/allegheny.png' as string | null,
  /** Any color token from src/styles/tokens.css, for example { '--mint-700': '#0E7356' }. */
  colors: {} as Record<string, string>,
  linkPhone: '866-730-2368',
};
