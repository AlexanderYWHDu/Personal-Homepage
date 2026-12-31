import type { Lang } from '../content/types.ts';

export type Route = { kind: 'home' | 'writing' | 'about' } | { kind: 'room' | 'article'; id: string };

/** Where a page lies, from the root of the site; always ends in a slash. */
export function pathOf(r: Route, lang: Lang): string {
  const rest = r.kind === 'home' ? '' : r.kind === 'room' ? `${r.id}/` : r.kind === 'article' ? `writing/${r.id}/` : `${r.kind}/`;
  return `ashore/${lang === 'en' ? 'en/' : ''}${rest}`;
}

/** The feed of what is new, next to the front page. */
export const feedPath = (lang: Lang): string => `${pathOf({ kind: 'home' }, lang)}feed.xml`;

/** The way back from a page to the root of the site, wherever that is served from. */
export const rootOf = (path: string): string => '../'.repeat(path.split('/').length - 1);
