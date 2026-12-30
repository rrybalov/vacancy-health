import { sampleSource } from './data/sample';
import type { BoardSource } from './data/types';

/** Swap this for the live source when the back end is ready. */
export const source: BoardSource = sampleSource;

/** Co-branding is per county: the next county changes this, not the code. */
export const county = {
  name: 'Allegheny County',
  /** Path under public/, for example "county/allegheny.png". Until it is set, the name shows instead. */
  logo: null as string | null,
  linkPhone: '866-730-2368',
};
