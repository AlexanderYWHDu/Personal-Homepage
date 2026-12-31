import { expect, test } from 'vitest';
import { feed } from '../../src/ashore/feed.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Bottle, Lang, Site, SiteWork } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, HERE = 'https://x.test/me/', t = { zh: '字', en: 'words' };
const of = (more: Partial<Site> = {}, lang: Lang = 'zh') => feed({ ...site, ...more }, HERE, lang), all = (xml: string, tag: string) => [...xml.split('</atom:link>').at(-1)!.matchAll(new RegExp(`<item>.*?<${tag}[^>]*>(.*?)</${tag}>`, 'g'))].map((m) => m[1]);
const put = (id: string, added?: string, more: Partial<SiteWork> = {}): SiteWork => { const { added: _, ...w } = site.works[0]!; return { ...w, id, ...(added ? { added } : {}), ...more }; }, note = (id: string, date?: string, more: Partial<Bottle> = {}): Bottle => ({ id, title: t, body: t, ...(date ? { date } : {}), ...more });

test('每条有完整的网址、不会变的编号、当天中午的时间；换个栏目编号不变', () => {
  const xml = of({ works: [put('a', '2026-12-29')], bottles: [note('b', '2027-01-15')], posts: [], thoughts: [] });
  expect(all(xml, 'link')).toEqual([`${HERE}ashore/writing/b/`, `${HERE}ashore/record-shop/#a`]); expect(all(xml, 'guid')).toEqual(['article:b', 'work:a']); expect(all(xml, 'pubDate')).toEqual(['Fri, 15 Jan 2027 12:00:00 +0800', 'Tue, 29 Dec 2026 12:00:00 +0800']); expect(xml).toContain('<guid isPermaLink="false">');
  expect(all(of({ works: [put('a', '2026-12-29', { room: 'arcade' })], bottles: [], thoughts: [], posts: [] }), 'guid')).toEqual(['work:a']);
});
test('日期不全的、草稿、没写哪天放上来的、论文，都不发出去', () => {
  expect(all(of({ works: [put('never'), put('p', undefined, { kind: 'paper', text: t, year: 2025 })], bottles: [note('month', '2026.10'), note('none'), note('draft', '2026-10-01', { draft: true }), note('good', '2026-10-02')], thoughts: [], posts: [] }), 'guid')).toEqual(['article:good']);
});
test('最多三十条，新的在前', () => {
  const ids = all(of({ works: Array.from({ length: 40 }, (_, i) => put(`w${i}`, `2026-0${1 + (i % 9)}-1${i % 7}`)), bottles: [], thoughts: [], posts: [] }), 'pubDate').map((s) => Date.parse(s!)); expect(ids).toHaveLength(30); expect(ids).toEqual([...ids].sort((a, b) => b - a));
});
test('标题里有 & < ]]> 和看不见的字，都写得安全', () => {
  const xml = of({ works: [put('a', '2026-12-29', { title: { zh: 'R&B <3 ]]> "x"\u0007', en: 'x' } })] }); expect(xml).toContain('<title>R&amp;B &lt;3 ]]&gt; "x"</title>'); expect(xml).not.toContain('\u0007');
});
test('两种语言各一份，自己的地址写对', () => {
  expect(of()).toContain(`<atom:link href="${HERE}ashore/feed.xml" rel="self"`); const en = of({}, 'en'); expect(en).toContain(`${HERE}ashore/en/feed.xml`); expect(en).toContain('<language>en</language>'); expect(en).toContain(`${HERE}ashore/en/record-shop/#`); expect(all(en, 'guid')).toEqual(all(of(), 'guid')); expect(all(en, 'guid').length).toBeGreaterThan(10);
});
