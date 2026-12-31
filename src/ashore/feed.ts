// What is new, for whoever follows the site in a reader.
import type { Lang, Site } from '../content/types.ts';
import { articles, dateKey } from './articles.ts';
import { HTML_LANG } from './Document.tsx';
import { recent } from './recent.ts';
import { lead } from './rooms.ts';
import { feedPath, pathOf, type Route } from './routes.ts';
import { opening } from './Writing.tsx';

const MOST = 30, DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Safe between two tags; what XML has no place for at all is left out. */
// eslint-disable-next-line no-control-regex
const plainly = (s: string): string => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/** Noon where the owner’s calendar is, so that the day is the same for most readers. */
function stamp([year, month, day]: [number, number, number]): string {
  return `${DAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]}, ${String(day).padStart(2, '0')} ${MONTHS[month - 1]} ${year} 12:00:00 +0800`;
}

/** Works with a day they were put up, and writing with a whole date. Drafts stay out: what has gone out cannot be taken back. */
export function feed(site: Site, address: string, lang: Lang): string {
  const at = (r: Route) => address + pathOf(r, lang), copy = (key: string) => site.copy[key]![lang];
  const items = [
    ...recent(site).map((w) => ({ day: dateKey(w.added)!, title: w.title[lang], link: `${at({ kind: 'room', id: w.room })}#${w.id}`, id: `work:${w.id}`, text: [lead(w, lang), ...(w.about ?? []).map((o) => o[lang])].join(lang === 'zh' ? '' : ' ') })),
    ...articles(site).filter((o) => o.kind !== 'paper' && !o.draft).flatMap((o) => { const day = dateKey(o.date); return day?.[1] && day[2] ? [{ day, title: o.title[lang], link: at({ kind: 'article', id: o.id }), id: `article:${o.id}`, text: opening(o.body, lang) }] : []; }),
  ].sort((a, b) => b.day[0] - a.day[0] || b.day[1] - a.day[1] || b.day[2] - a.day[2]).slice(0, MOST);
  // The number of an entry never changes, whatever becomes of its name or its place
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${plainly(`${site.me.name}: ${copy('feed')}`)}</title>
<link>${at({ kind: 'home' })}</link>
<description>${plainly(copy('intro'))}</description>
<language>${HTML_LANG[lang]}</language>
<atom:link href="${address}${feedPath(lang)}" rel="self" type="application/rss+xml" />
${items.map((o) => `<item><title>${plainly(o.title)}</title><link>${plainly(o.link)}</link><guid isPermaLink="false">${plainly(o.id)}</guid><pubDate>${stamp(o.day)}</pubDate><description>${plainly(o.text)}</description></item>`).join('\n')}
</channel></rss>
`;
}
