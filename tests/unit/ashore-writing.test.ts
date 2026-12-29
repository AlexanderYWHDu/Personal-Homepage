import { expect, test } from 'vitest';
import type { Assets } from '../../src/ashore/Document.tsx';
import { articles } from '../../src/ashore/articles.ts';
import { chosen } from '../../src/ashore/client/filter.ts';
import { plain, toHtml } from '../../src/ashore/markdown.ts';
import { pages } from '../../src/ashore/pages.tsx';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Site } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, assets: Assets = { css: [], js: 'a.js', preload: [] };
const html = (path: string, s: Site = site) => { const p = pages(s, 'https://x.test/').find((o) => o.path === path); if (!p) throw new Error(`没有 ${path}`); return p.render(assets); };
const edit = (more: Partial<Site>): Site => ({ ...site, ...more });

test('Markdown：标题从二级开始，HTML 按字面显示，图片指到 posts/，外链新开', () => {
  const h = toHtml('# 一\n\n<b>x</b> [a](https://a.test) ![图](p.jpg)\n\n> 引\n\n`c`', '../../../');
  expect(h).toContain('<h2>一</h2>'); expect(h).toContain('&lt;b&gt;'); expect(h).toMatch(/src="\.\.\/\.\.\/\.\.\/posts\/p\.jpg"/); expect(h).toMatch(/target="_blank" rel="noopener"/);
});
test('Markdown：从哪一级写起都行，层次照旧；站内链接不新开；写不成脚本链接', () => {
  expect(toHtml('## 大\n\n### 小\n\n## 又一个', '')).toMatch(/<h2>大<\/h2>\s*<h3>小<\/h3>\s*<h2>又一个<\/h2>/);
  expect(toHtml('[b](../loop/)', '')).not.toContain('target'); expect(toHtml('[c](javascript:alert(1))', '')).not.toContain('href');
});
test('正文开头去掉记号', () => {
  expect(plain('## 小标题\n\n第一段，*斜的*，`码`，[链接](https://a.test)。\n\n![图](p.jpg)\n\n第二段')).toBe('第一段，斜的，码，链接。 第二段');
  const of = (path: string) => /name="description" content="([^"]*)"/.exec(html(path))![1]!;
  for (const o of articles(site)) for (const lang of ['', 'en/']) { const d = of(`ashore/${lang}writing/${o.id}/`); expect(d.length, o.id).toBeGreaterThan(8); expect(d.length, o.id).toBeLessThanOrEqual(161); expect(d, o.id).not.toMatch(/\*|##/); }
});
test('草稿页写着 noindex，改完的没有；论文没有', () => {
  const done = edit({ bottles: site.bottles.map(({ draft: _, ...b }) => b) });
  expect(html('ashore/writing/loop/')).toContain('content="noindex"'); expect(html('ashore/writing/loop/', done)).not.toContain('noindex'); expect(html('ashore/writing/self-control/')).not.toContain('noindex');
  expect(html('ashore/about/')).toContain('content="noindex"'); expect(html('ashore/about/', done)).not.toContain('noindex'); expect(html('ashore/writing/')).not.toContain('noindex');
});
test('自我介绍两只瓶子接成一篇，中间不断开，只出现在关于我', () => {
  const flat = html('ashore/about/').replace(/<\/p>\s*<p>/g, '|'); expect(flat).toContain('简单说，我是一个|把《恋人へ》听得'); expect(flat).toContain('我叫 Alexander Du');
  expect(html('ashore/en/about/').replace(/<\/p>\s*<p>/g, '|')).toContain('In short, I am a|person who has played');
  expect(pages(site, '').some((p) => /writing\/(introduction|rest|finder)\//.test(p.path))).toBe(false); expect(html('ashore/writing/')).not.toContain('自我介绍');
  const one = html('ashore/about/', edit({ bottles: site.bottles.filter((b) => b.id !== 'rest') })); expect(one).toContain('简单说，我是一个'); expect(one).not.toContain('把《恋人へ》听得');
});
test('关于我：四项、24 个技能、四件东西各有一句、联系方式、源代码', () => {
  for (const lang of ['zh', 'en'] as const) {
    const h = html(lang === 'zh' ? 'ashore/about/' : 'ashore/en/about/').replaceAll('&#39;', "'"), has = (s: string) => expect(h).toContain(s);
    expect(h.match(/<details[^>]*data-skill/g)).toHaveLength(24);
    for (const s of site.skills) { has(s.name[lang]); has(s.intro[lang]); has(s.cares[lang]); }
    for (const o of site.items) { has(o.name[lang]); has(o.memory[lang]); has(`ashore/img/item-${o.id}.webp`); }
    for (const o of site.contact) has(`href="${o.url}"`); has(`href="${site.me.repo}"`); for (const s of ['mind', 'spirit', 'body', 'hands']) has(site.ui[s]![lang]);
    has(site.copy.siteText![lang].split('\n')[0]!.trim()); has(`?lang=${lang}`);
  }
});
test('只看哪一类，由网址末尾定；不认识的就是全部', () => {
  const kinds = ['bottle', 'paper']; expect(['#paper', '#bottle', '', '#post', '#%E0%A4%A'].map((h) => chosen(kinds, h))).toEqual(['paper', 'bottle', '', '', '']);
});
