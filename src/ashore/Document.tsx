// What every page is wrapped in. All of it runs while the site is being built, none of it in the browser.
import type { ComponentChildren } from 'preact';
import type { Lang, Site } from '../content/types.ts';
import { rooms } from './rooms.ts';
import { pathOf, type Route } from './routes.ts';

export interface View { site: Site; lang: Lang; route: Route; /** the way back to the root of the site */ root: string }
export interface Head { title: string; description: string; /** from the root of the site */ picture: string; draft?: boolean }
/** From the root of the site. */
export interface Assets { css: string[]; js: string; preload: string[] }

export const HTML_LANG: Record<Lang, string> = { zh: 'zh-CN', en: 'en' };
export const otherLang = (lang: Lang): Lang => (lang === 'zh' ? 'en' : 'zh');

/** The pages' own wording. A missing one stops the build. */
export function word(v: View, key: string): string {
  const t = v.site.copy[key];
  if (!t) throw new Error(`ashore.yaml: 缺少 ${key}`);
  return t[v.lang];
}

export const link = (v: View, r: Route, hash = ''): string => `${v.root}${pathOf(r, v.lang)}${hash && `#${hash}`}`;

/** Runs before anything is drawn, so that nothing shows and then hides; taken back if the script never comes. (Preact leaves an `onerror` out of the HTML.) */
const EARLY = "(function(c){c.add('js');addEventListener('error',function(e){if(e.target.tagName==='SCRIPT')c.remove('js')},true)})(document.documentElement.classList)";

export function Document({ view: v, head, assets, address, children }: { view: View; head: Head; assets: Assets; address: string; children: ComponentChildren }) {
  const at = (lang: Lang) => address + pathOf(v.route, lang), other = otherLang(v.lang), title = word(v, 'title');
  const front = v.route.kind === 'home', full = front ? `${title} · ${v.site.me.name}` : `${head.title} · ${title}`;
  const go = (r: Route, name: string) => <a href={link(v, r)} {...(pathOf(r, v.lang) === pathOf(v.route, v.lang) ? { 'aria-current': 'page' as const } : r.kind === 'writing' && v.route.kind === 'article' ? { 'aria-current': 'true' as const } : {})}>{name}</a>;
  const inside = rooms(v.site).map((r) => go({ kind: 'room', id: r.place.id }, r.place.name[v.lang]));
  // Written out twice, once in a row and once folded up; only one of the two is ever on show
  const more = (
    <>
      {go({ kind: 'writing' }, word(v, 'writing'))}{go({ kind: 'about' }, word(v, 'about'))}
      <a data-other href={`${v.root}${pathOf(v.route, other)}`} lang={HTML_LANG[other]} hreflang={HTML_LANG[other]}>{word(v, 'other')}</a>
      <a href={`${v.root}?lang=${v.lang}`}>{word(v, 'island')}</a>
    </>
  );
  return (
    <html lang={HTML_LANG[v.lang]}>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0c1a20" />
        <title>{full}</title>
        <meta name="description" content={head.description} />
        {head.draft && <meta name="robots" content="noindex" />}
        <link rel="icon" type="image/svg+xml" href={`${v.root}favicon.svg`} />
        <link rel="canonical" href={at(v.lang)} />
        <link rel="alternate" hreflang="zh-CN" href={at('zh')} />
        <link rel="alternate" hreflang="en" href={at('en')} />
        <link rel="alternate" hreflang="x-default" href={at('zh')} />
        <meta {...{ property: 'og:type' }} content={v.route.kind === 'article' ? 'article' : 'website'} />
        <meta {...{ property: 'og:url' }} content={at(v.lang)} />
        <meta {...{ property: 'og:title' }} content={full} />
        <meta {...{ property: 'og:description' }} content={head.description} />
        <meta {...{ property: 'og:image' }} content={address + head.picture} />
        <meta {...{ property: 'og:image:width' }} content="1200" />
        <meta {...{ property: 'og:image:height' }} content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script dangerouslySetInnerHTML={{ __html: EARLY }} />
        {assets.css.map((f) => <link key={f} rel="stylesheet" href={v.root + f} />)}
        {assets.preload.map((f) => <link key={f} rel="modulepreload" href={v.root + f} />)}
        <script type="module" src={v.root + assets.js} />
      </head>
      <body class={v.route.kind} {...(v.route.kind === 'room' ? { 'data-room': v.route.id } : {})}>
        <a class="skip" href="#main">{word(v, 'skip')}</a>
        <header class="bar">
          {/* The front page is all rooms, and says its name in large letters */}
          {!front && <><a class="home" href={link(v, { kind: 'home' })}>{title}</a><nav class="wide" aria-label={word(v, 'rooms')}>{inside}</nav></>}
          <nav class="wide more" aria-label={word(v, 'pages')}>{more}</nav>
          {!front && <details class="menu"><summary>{word(v, 'menu')}</summary><nav aria-label={word(v, 'menu')}>{inside}{more}</nav></details>}
        </header>
        {children}
      </body>
    </html>
  );
}
