import { renderToString } from 'preact-render-to-string';
import type { ComponentChildren } from 'preact';
import type { Lang, Site, Text } from '../content/types.ts';
import { Document, word, type Assets, type Head, type View } from './Document.tsx';
import { AboutPage } from './About.tsx';
import { articles, introduction } from './articles.ts';
import { HomePage } from './Home.tsx';
import { RoomPage } from './Room.tsx';
import { rooms } from './rooms.ts';
import { pathOf, rootOf, type Route } from './routes.ts';
import { ArticlePage, opening, WritingPage } from './Writing.tsx';

/** A text with nothing in the other language. */
const only = (body: Partial<Text>): Pick<Head, 'only'> => (body.zh === undefined ? { only: 'en' } : body.en === undefined ? { only: 'zh' } : {});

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
  const all = rooms(site), written = articles(site);
  for (const lang of ['zh', 'en'] as const) {
    page(lang, { kind: 'home' }, (v) => ({
      head: { title: word(v, 'title'), description: `${site.me.name}: ${word(v, 'tagline')}`, picture: 'ashore/img/home.jpg' },
      body: <HomePage view={v} rooms={all} articles={written} />,
    }));
    for (const room of all) page(lang, { kind: 'room', id: room.place.id }, (v) => {
      const inside = [...room.works.map((w) => w.title[lang]), ...room.tracks.map((o) => o.title[lang])].slice(0, 6).join(lang === 'zh' ? '、' : ', ');
      return { head: { title: room.place.name[lang], description: inside || word(v, 'empty'), picture: `ashore/img/${room.place.id}.jpg` }, body: <RoomPage view={v} room={room} all={all} /> };
    });
    page(lang, { kind: 'writing' }, (v) => ({
      head: { title: word(v, 'writing'), description: written.slice(0, 6).map((o) => o.title[lang]).join(lang === 'zh' ? '、' : ', ') || word(v, 'empty'), picture: 'ashore/img/home.jpg' },
      body: <WritingPage view={v} articles={written} />,
    }));
    written.forEach((o, i) => page(lang, { kind: 'article', id: o.id }, (v) => ({
      head: { title: o.title[lang], description: opening(o.body, lang) || o.title[lang], picture: `ashore/img/${o.room ?? 'home'}.jpg`, draft: !!o.draft, ...only(o.body) },
      body: <ArticlePage view={v} article={o} newer={written[i - 1]} older={written[i + 1]} />,
    })));
    page(lang, { kind: 'about' }, (v) => {
      const said = introduction(site);
      return { head: { title: word(v, 'about'), description: said[0] ? opening(said[0].body, lang) : site.me.name, picture: 'ashore/img/home.jpg', draft: said.some((b) => b.draft) }, body: <AboutPage view={v} /> };
    });
  }
  return out;
}
