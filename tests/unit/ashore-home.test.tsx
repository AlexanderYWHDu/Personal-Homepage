import { renderToString } from 'preact-render-to-string';
import { expect, test } from 'vitest';
import type { Article } from '../../src/ashore/articles.ts';
import { litKeys, other } from '../../src/ashore/client/home.ts';
import type { View } from '../../src/ashore/Document.tsx';
import { HomePage } from '../../src/ashore/Home.tsx';
import { rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

const store = (v: string | null) => ({ getItem: () => v }) as unknown as Storage;
test('点亮过哪些房间，从存档里读；存档没有、坏了、不让读，都当没玩过', () => {
  expect(litKeys(store(JSON.stringify({ v: 1, keys: ['a-key', 3, 'b-key'] })))).toEqual(['a-key', 'b-key']);
  for (const s of [null, store(null), store('{'), store('null'), store('{"v":2,"keys":["a"]}'), store('{"v":1,"keys":"a"}'), { getItem: () => { throw new Error('denied'); } } as unknown as Storage]) expect(litKeys(s)).toEqual([]);
});
test('随手翻到的总和上一次不同，除非只有一件', () => {
  for (const r of [0, 0.2, 0.5, 0.99, 0.999999]) { const n = other(3, 1, () => r); expect([0, 2]).toContain(n); expect(other(1, 0, () => r)).toBe(0); expect(other(3, null, () => r)).toBeLessThan(3); expect(other(3, 7, () => r)).toBeLessThan(3); }
});
test('刚漂来的是列表最前面的三篇，论文不算；不足三篇有几篇写几篇，一篇没有写“还空着”', () => {
  const site = validate(readContentDir('content')).content!, view: View = { site, lang: 'zh', route: { kind: 'home' }, root: '../' };
  const latest = (list: Article[]) => { const html = renderToString(<HomePage view={view} rooms={rooms(site)} articles={list} />); return html.slice(html.indexOf('data-drifted'), html.indexOf('data-leaves')); };
  const piece = (id: string, kind: Article['kind'] = 'thought'): Article => ({ id, kind, title: { zh: `题${id}`, en: id }, body: { zh: '字' } }), all = [piece('p', 'paper'), ...['a', 'b', 'c', 'd'].map((id) => piece(id))], three = latest(all);
  expect(all.map((o) => three.includes(o.title.zh))).toEqual([false, true, true, true, false]);
  expect(latest(all.filter((o) => o.kind === 'paper'))).toContain('还空着'); expect(latest(all.filter((o) => o.kind === 'thought').slice(0, 1)).match(/<li>/g)).toHaveLength(1);
});
