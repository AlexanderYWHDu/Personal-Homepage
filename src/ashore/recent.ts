// What is new, for the front page and the feed.
import type { Lang, Site, SiteWork } from '../content/types.ts';
import { dateKey } from './articles.ts';
import { SECTIONS } from './rooms.ts';

/** The latest on top. What was put up on one day is dealt out a kind at a time, in the order of the sections, so that it is never six books in a row. */
export function recent(site: Site, most = Infinity): SiteWork[] {
  const days = [...new Set(site.works.flatMap((w) => w.added ?? []))].sort().reverse(), order = [...SECTIONS, ...new Set(site.works.map((w) => w.room).filter((id) => !SECTIONS.includes(id)))];
  return days.flatMap((day) => {
    const piles = order.map((id) => site.works.filter((w) => w.added === day && w.room === id));
    return Array.from({ length: Math.max(...piles.map((p) => p.length)) }, (_, i) => piles.flatMap((p) => p[i] ?? [])).flat();
  }).slice(0, most);
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** “2026.12”, “Dec 2026”. */
export function month(date: string, lang: Lang): string {
  const [year, m] = dateKey(date) ?? [0, 0];
  return lang === 'zh' ? `${year}.${String(m).padStart(2, '0')}` : `${MONTHS[m - 1]} ${year}`;
}
