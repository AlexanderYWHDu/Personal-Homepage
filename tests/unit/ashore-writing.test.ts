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
  for (const o of articles(site)) for (const lang of ['', 'en/']) { const d = of(`ashore/${lang}writing/${o.id}/`); expect(d.length, o.id).toBeGreaterThan(0); expect(d.length, o.id).toBeLessThanOrEqual(161); expect(d, o.id).not.toMatch(/\*|##/); }
});
test('草稿页写着 noindex，改完的没有；论文没有', () => {
  const t = { zh: '字', en: 'words' }, some = (more: object) => edit({ bottles: ['introduction', 'b'].map((id) => ({ id, title: t, body: t, ...more })), works: [{ ...site.works[0]!, id: 'essay', kind: 'paper', text: t }] }), draft = some({ draft: true }), done = some({});
  expect(html('ashore/writing/b/', draft)).toContain('content="noindex"'); expect(html('ashore/writing/b/', done)).not.toContain('noindex'); expect(html('ashore/writing/essay/', draft)).not.toContain('noindex');
  expect(html('ashore/about/', draft)).toContain('content="noindex"'); expect(html('ashore/about/', done)).not.toContain('noindex'); expect(html('ashore/writing/', draft)).not.toContain('noindex');
});
test('自我介绍两只瓶子接成一篇，中间不断开，只出现在关于我', () => {
  const half = (id: string, zh: string, en: string) => ({ id, title: { zh: `${id}标题`, en: id }, body: { zh, en } }), first = half('introduction', '我是一个', 'I am a'), rest = half('rest', '写完的人。', 'person who finished.'), both = edit({ bottles: [rest, first] }), flat = (path: string, s: Site) => html(path, s).replace(/<\/p>\s*<p>/g, '|');
  expect(flat('ashore/about/', both)).toContain('我是一个|写完的人。'); expect(flat('ashore/en/about/', both)).toContain('I am a|person who finished.');
  expect(pages(both, '').some((p) => /writing\/(introduction|rest|finder)\//.test(p.path))).toBe(false); expect(html('ashore/writing/', both)).not.toContain('introduction标题');
  const one = html('ashore/about/', edit({ bottles: [first] })); expect(one).toContain('我是一个'); expect(one).not.toContain('写完的人'); expect(html('ashore/about/', edit({ bottles: [] }))).toContain(site.me.name);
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
