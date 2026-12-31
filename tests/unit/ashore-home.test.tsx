import { renderToString } from 'preact-render-to-string';
import { expect, test } from 'vitest';
import { articles, type Article } from '../../src/ashore/articles.ts';
import { another } from '../../src/ashore/client/home.ts';
import type { View } from '../../src/ashore/Document.tsx';
import { HomePage } from '../../src/ashore/Home.tsx';
import { month, recent } from '../../src/ashore/recent.ts';
import { rooms, SECTIONS } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Lang, Site, SiteWork } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, t = { zh: '字', en: 'words' };
const home = (s: Site = site, list: Article[] = articles(s), lang: Lang = 'zh') => { const view: View = { site: s, lang, route: { kind: 'home' }, root: '../' }; return renderToString(<HomePage view={view} rooms={rooms(s)} articles={list} />); };
const from = (html: string, a: string, b: string) => { const i = html.indexOf(a); return i < 0 ? '' : html.slice(i, html.indexOf(b, i)); };
const put = (id: string, room: string, added?: string): SiteWork => { const { added: _, ...w } = site.works[0]!; return { ...w, id, room, title: { zh: `题${id}`, en: id }, ...(added ? { added } : {}) }; };

test('最近：新的在前；同一天放上来的按栏目轮流，不会连着六本书；没写日期的不进', () => {
  const works = [put('b1', 'bookshop', '2026-12-29'), put('b2', 'bookshop', '2026-12-29'), put('g', 'arcade', '2026-12-29'), put('r', 'record-shop', '2026-12-29'), put('old', 'record-shop', '2026-01-02'), put('new', 'workshop', '2027-01-01'), put('never', 'arcade')], own = { ...site, works };
  expect(recent(own).map((w) => w.id)).toEqual(['new', 'r', 'b1', 'g', 'b2', 'old']); expect(recent(own, 2).map((w) => w.id)).toEqual(['new', 'r']); expect(recent({ ...site, works: [] })).toEqual([]);
  expect(from(home(own), 'class="fresh"', 'class="side"')).not.toContain('题never'); expect(home({ ...site, works: [put('x', 'arcade')] })).not.toContain('class="fresh"');
});
test('年月：2026.12，Dec 2026', () => { expect(month('2026-12-29', 'zh')).toBe('2026.12'); expect(month('2026-12-29', 'en')).toBe('Dec 2026'); expect(month('2027-01-02', 'zh')).toBe('2027.01'); });
test('桌上八样东西各去一个栏目，写着名字和件数；空的栏目不写 0', () => {
  const html = home(), all = rooms(site); expect([...html.matchAll(/class="thing" data-room="([^"]+)" href="\.\.\/ashore\/([^"]+)\/"/g)].map((m) => [m[1], m[2]])).toEqual(SECTIONS.map((id) => [id, id]));
  for (const r of all) expect(html).toContain(`<b>${site.copy[`in-${r.place.id}`]!.zh}</b>${r.works.length + r.tracks.length ? ` <i>${r.works.length + r.tracks.length}</i>` : ''}`);
  expect(home({ ...site, works: [], tracks: [] })).not.toContain('<i>');
});
test('近况没写就没有那一块；“做什么的”写了才出现', () => {
  const { now: _, ...rest } = site, { who: __, ...about } = site.about;
  expect(home({ ...site, now: { updated: '2027-02-03', items: [{ label: { zh: '在听', en: 'Listening' }, text: { zh: '那张', en: 'that one' } }] } })).toMatch(/id="now".*2027\.02.*在听.*那张/); expect(home(rest as Site)).not.toContain('id="now"');
  expect(home({ ...site, about: { ...about, who: t } })).toContain('class="who"'); expect(home({ ...site, about })).not.toContain('class="who"');
});
test('文章是最前面的三篇，论文不算；一篇也没有时没有那一块', () => {
  const latest = (list: Article[]) => from(home(site, list), 'class="latest"', '</section>'), piece = (id: string, kind: Article['kind'] = 'note'): Article => ({ id, kind, title: { zh: `题${id}`, en: id }, body: { zh: '字' } }), all = [piece('p', 'paper'), ...['a', 'b', 'c', 'd'].map((id) => piece(id))];
  expect(all.map((o) => latest(all).includes(o.title.zh))).toEqual([false, true, true, true, false]); expect(latest([])).toBe('');
});
test('随便看看：每件东西一个去处，没有重的，曲子指到那一首；没有东西就没有按钮', () => {
  const places = (html: string) => /data-random="([^"]*)"/.exec(html)?.[1]!.split(' ') ?? [], all = places(home());
  expect(new Set(all).size).toBe(all.length); expect(all.length).toBe(site.works.length + site.tracks.length + articles(site).filter((o) => o.kind !== 'paper').length);
  for (const o of site.tracks) expect(all).toContain(`../ashore/composition-room/#${o.id}`); for (const w of site.works) expect(all.filter((o) => o.endsWith(`#${w.id}`))).toHaveLength(1);
  expect(places(home({ ...site, works: [], tracks: [] }, []))).toEqual([]);
});
test('随便看看：和上一次不同，除非只有一件', () => {
  for (const r of [0, 0.2, 0.5, 0.99, 0.999999]) { const all = ['a', 'b', 'c'], go = (list: string[], last: string | null) => another(list, last, () => r); expect(['a', 'c']).toContain(go(all, 'b')); expect(go(['a'], 'a')).toBe('a'); expect(all).toContain(go(all, null)); expect(all).toContain(go(all, 'gone')); }
});
