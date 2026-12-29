import { expect, test } from 'vitest';
import { word, type Assets } from '../../src/ashore/Document.tsx';
import { pages } from '../../src/ashore/pages.tsx';
import { pathOf, rootOf } from '../../src/ashore/routes.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, all = pages(site, 'https://x.test/');
const assets: Assets = { css: ['assets/a.css'], js: 'assets/a.js', preload: ['assets/b.js'] };

test('路径：中文在 ashore/，英文在 ashore/en/，前缀正好退回根目录', () => {
  expect(pathOf({ kind: 'home' }, 'zh')).toBe('ashore/'); expect(pathOf({ kind: 'home' }, 'en')).toBe('ashore/en/');
  expect(pathOf({ kind: 'room', id: 'arcade' }, 'en')).toBe('ashore/en/arcade/'); expect(pathOf({ kind: 'article', id: 'loop' }, 'zh')).toBe('ashore/writing/loop/');
  expect(rootOf('ashore/')).toBe('../'); expect(rootOf('ashore/en/writing/loop/')).toBe('../../../../');
});
test('每页都有标题、说明、预览图、正网址，两种语言互相标明', () => {
  for (const p of all) {
    const html = p.render(assets);
    expect(html).toMatch(/^<!doctype html><html lang="(zh-CN|en)"/i);
    for (const s of [/<title>[^<]+<\/title>/, /name="description" content="[^"]+"/, /og:image" content="https:\/\/x\.test\/ashore\/img\/[a-z-]+\.jpg"/]) expect(html, p.path).toMatch(s);
    for (const s of [`rel="canonical" href="https://x.test/${p.path}"`, 'hreflang="zh-CN"', 'hreflang="en"', 'hreflang="x-default"', `href="${rootOf(p.path)}assets/a.css"`, `src="${rootOf(p.path)}assets/a.js"`]) expect(html, p.path).toContain(s);
  }
  expect(new Set(all.map((p) => p.render(assets).match(/<title>(.*?)</)![1])).size).toBe(all.length);
  expect(new Set(all.map((p) => p.path)).size).toBe(all.length);
});
test('缺了文字就报错，不把编号印出来', () => {
  expect(() => word({ site, lang: 'zh', route: { kind: 'home' }, root: '../' }, 'no-such')).toThrow(/ashore\.yaml.*no-such/);
});
