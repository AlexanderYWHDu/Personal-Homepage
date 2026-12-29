import { renderToString } from 'preact-render-to-string';
import type { ComponentChildren } from 'preact';
import type { Lang, Site } from '../content/types.ts';
import { Document, word, type Assets, type Head, type View } from './Document.tsx';
import { pathOf, rootOf, type Route } from './routes.ts';

export interface Page { path: string; render(assets: Assets): string }

/** Every page there is, in both languages. `address` is where the site will be found. */
export function pages(site: Site, address: string): Page[] {
  const out: Page[] = [];
  const page = (lang: Lang, route: Route, make: (v: View) => { head: Head; body: ComponentChildren }) => {
    const path = pathOf(route, lang), view: View = { site, lang, route, root: rootOf(path) };
    out.push({ path, render: (assets) => {
      const { head, body } = make(view);
      return `<!doctype html>${renderToString(<Document view={view} head={head} assets={assets} address={address}>{body}</Document>)}\n`;
    } });
  };
  for (const lang of ['zh', 'en'] as const) {
    page(lang, { kind: 'home' }, (v) => ({
      head: { title: word(v, 'title'), description: `${site.me.name}: ${word(v, 'tagline')}`, picture: 'ashore/img/home.jpg' },
      body: <main id="main"><h1>{word(v, 'title')}</h1><p>{site.me.name}</p><p>{word(v, 'tagline')}</p></main>,
    }));
  }
  return out;
}
