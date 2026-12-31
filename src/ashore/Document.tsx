// What every page is wrapped in. All of it runs while the site is being built, none of it in the browser.
import type { ComponentChildren } from 'preact';
import type { Lang, Place, Site } from '../content/types.ts';
import { LANG_KEY, prefer } from '../state/lang.ts';
import { SAVE_KEY } from '../state/save.ts';
import { rooms } from './rooms.ts';
import { feedPath, pathOf, type Route } from './routes.ts';

export interface View { site: Site; lang: Lang; route: Route; /** the way back to the root of the site */ root: string }
export interface Head { title: string; description: string; /** from the root of the site */ picture: string; draft?: boolean; /** the one language its text is written in, if there is only one */ only?: Lang }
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

/** What a section is called here, wherever it comes up. In the game it is a room, with a name of its own. */
export const sectionName = (v: View, p: Place): string => (v.site.copy[`in-${p.id}`] ?? p.name)[v.lang];

export const link = (v: View, r: Route, hash = ''): string => `${v.root}${pathOf(r, v.lang)}${hash && `#${hash}`}`;

/** Runs before anything is drawn, so that nothing shows and then hides; taken back if the script never comes. (Preact leaves an `onerror` out of the HTML.) */
const READY = "(function(c){c.add('js');addEventListener('error',function(e){if(e.target.tagName==='SCRIPT')c.remove('js')},true)})(document.documentElement.classList)";

/**
 * Also before anything is drawn: works out the language the visitor reads and writes it on `<html data-reads>`, where the
 * stylesheet finds it. The front page goes over to that language by itself, but only for somebody who has just come from
 * elsewhere: inside the site, on the way back, or for a crawler, the address says which language it is.
 */
function settle(prefer: (kept: string | null, save: string | null, languages: readonly string[], zone: string) => Lang, keys: [string, string], home: boolean, own: Lang, root: string, other: string): void {
  const h = document.documentElement, read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
  let zone = '';
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* no clock to go by */ }
  const reads = prefer(read(keys[0]), read(keys[1]), navigator.languages || [], zone);
  h.dataset.reads = reads;
  const way = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  if (!home || reads === own || (way && way.type !== 'navigate') || document.referrer.startsWith(new URL(root, location.href).href) || /bot|crawl|spider|slurp|preview|externalhit/i.test(navigator.userAgent)) return;
  h.classList.add('away'); setTimeout(() => h.classList.remove('away'), 3000);          // nothing of the wrong language flashes by; back in sight if the other page never comes
  location.replace(other + location.search + location.hash);
}
export const early = (home: boolean, own: Lang, root: string): string => `${READY};(${settle})(${prefer},${JSON.stringify([LANG_KEY, SAVE_KEY])},${home},"${own}","${root}","${root}${pathOf({ kind: 'home' }, otherLang(own))}")`;

export function Document({ view: v, head, assets, address, children }: { view: View; head: Head; assets: Assets; address: string; children: ComponentChildren }) {
  const at = (lang: Lang) => address + pathOf(v.route, lang), other = otherLang(v.lang), { name } = v.site.me;
  const front = v.route.kind === 'home', full = front ? `${name} · ${head.title}` : `${head.title} · ${name}`;
  const go = (r: Route, name: string) => <a href={link(v, r)} {...(pathOf(r, v.lang) === pathOf(v.route, v.lang) ? { 'aria-current': 'page' as const } : r.kind === 'writing' && v.route.kind === 'article' ? { 'aria-current': 'true' as const } : {})}>{name}</a>;
  const inside = rooms(v.site).map((r) => go({ kind: 'room', id: r.place.id }, sectionName(v, r.place)));
  // Written out twice, once in a row and once folded up; only one of the two is ever on show
  const more = (
    <>
      {go({ kind: 'writing' }, word(v, 'writing'))}{v.site.now && <a href={link(v, { kind: 'home' }, 'now')}>{word(v, 'now')}</a>}{go({ kind: 'about' }, word(v, 'about'))}
      <a data-other href={`${v.root}${pathOf(v.route, other)}`} lang={HTML_LANG[other]} hreflang={HTML_LANG[other]}>{word(v, 'other')}</a>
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
        <link rel="alternate" hreflang="x-default" href={at('en')} />
        <link rel="alternate" type="application/rss+xml" title={`${name}: ${word(v, 'feed')}`} href={v.root + feedPath(v.lang)} />
        <meta {...{ property: 'og:type' }} content={v.route.kind === 'article' ? 'article' : 'website'} />
        <meta {...{ property: 'og:url' }} content={at(v.lang)} />
        <meta {...{ property: 'og:title' }} content={full} />
        <meta {...{ property: 'og:description' }} content={head.description} />
        <meta {...{ property: 'og:image' }} content={address + head.picture} />
        <meta {...{ property: 'og:image:width' }} content="1200" />
        <meta {...{ property: 'og:image:height' }} content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <script dangerouslySetInnerHTML={{ __html: early(front, v.lang, v.root) }} />
        {assets.css.map((f) => <link key={f} rel="stylesheet" href={v.root + f} />)}
        {assets.preload.map((f) => <link key={f} rel="modulepreload" href={v.root + f} />)}
        <script type="module" src={v.root + assets.js} />
      </head>
      <body class={v.route.kind} {...(v.route.kind === 'room' ? { 'data-room': v.route.id } : {})}>
        <a class="skip" href="#main">{word(v, 'skip')}</a>
        {!(head.only && head.only !== other) && !front && <p class="also-in"><a data-other href={`${v.root}${pathOf(v.route, other)}`} lang={HTML_LANG[other]} hreflang={HTML_LANG[other]}>{v.site.copy.alsoIn![other]}</a></p>}
        <header class="bar">
          <a class="home" href={link(v, { kind: 'home' })} {...(front ? { 'aria-current': 'page' as const } : {})}>{name}</a>
          <nav class="wide" aria-label={word(v, 'sections')}>{inside}</nav>
          <nav class="wide more" aria-label={word(v, 'pages')}>{more}</nav>
          <details class="menu"><summary>{word(v, 'menu')}</summary><nav aria-label={word(v, 'menu')}>{inside}{more}</nav></details>
        </header>
        {children}
        <footer class="foot">
          <a class="to-island" href={`${v.root}?lang=${v.lang}`}><img src={`${v.root}ashore/img/island.webp`} width="345" height="200" alt="" loading="lazy" /><span>{word(v, 'footIsland')} <b>{word(v, 'island')}<span aria-hidden="true"> →</span></b></span></a>
          <nav aria-label={word(v, 'elsewhere')}><a href={v.root + feedPath(v.lang)}>RSS</a>{v.site.contact.map((o) => <a key={o.url} href={o.url} target="_blank" rel="noopener">{o.name[v.lang]}</a>)}</nav>
        </footer>
      </body>
    </html>
  );
}
