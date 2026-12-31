import type { SiteWork } from '../content/types.ts';

/** The records leaning on the wall behind the desk: the first two of those that hang in the shop. */
export const leaning = (works: SiteWork[]): SiteWork[] => works.filter((w) => w.kind === 'album' && w.featured).slice(0, 2);
