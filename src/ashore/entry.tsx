import site from 'virtual:site';
import type { Lang } from '../content/types.ts';
import { feed } from './feed.ts';
import { pages, type Page } from './pages.tsx';
import { feedPath } from './routes.ts';

/** What the plugin asks for, both while building and while developing. */
export const build = (address: string): Page[] => pages(site, address);
export const feeds = (address: string): { path: string; text: string }[] => (['zh', 'en'] satisfies Lang[]).map((lang) => ({ path: feedPath(lang), text: feed(site, address, lang) }));
