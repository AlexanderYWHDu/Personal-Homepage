import site from 'virtual:site';
import { pages, type Page } from './pages.tsx';

/** What the plugin asks for, both while building and while developing. */
export const build = (address: string): Page[] => pages(site, address);
