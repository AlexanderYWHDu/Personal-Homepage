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
  const t = { zh: '字', en: 'words' }, some = (more: object) => edit({ bottles: [{ id: 'b', title: t, body: t, ...more }], about: { text: t, ...more }, works: [{ ...site.works[0]!, id: 'essay', kind: 'paper', text: t }] }), draft = some({ draft: true }), done = some({});
  expect(html('ashore/writing/b/', draft)).toContain('content="noindex"'); expect(html('ashore/writing/b/', done)).not.toContain('noindex'); expect(html('ashore/writing/essay/', draft)).not.toContain('noindex');
  expect(html('ashore/about/', draft)).toContain('content="noindex"'); expect(html('ashore/about/', done)).not.toContain('noindex'); expect(html('ashore/writing/', draft)).not.toContain('noindex');
});
test('关于：写的那几段、“做什么的”、四件东西的平常话、联系方式、源代码；没有技能和属性，也没有游戏里的开场白', () => {
  const who = { zh: '做什么的', en: 'what they do' }, first = { id: 'introduction', title: { zh: '瓶子标题', en: 'bottle' }, body: { zh: '瓶子里的话', en: 'x' } }, own = edit({ about: { text: { zh: '第一段\n\n第二段', en: 'One\n\nTwo' }, who }, bottles: [first] });
  expect(html('ashore/about/', own)).toMatch(/做什么的.*<p>第一段<\/p><p>第二段<\/p>/); expect(html('ashore/en/about/', own)).toMatch(/what they do.*<p>One<\/p><p>Two<\/p>/); expect(html('ashore/about/', own)).not.toContain('瓶子');
  for (const lang of ['zh', 'en'] as const) {
    const h = html(lang === 'zh' ? 'ashore/about/' : 'ashore/en/about/').replaceAll('&#39;', "'"), has = (s: string) => expect(h).toContain(s);
    for (const o of site.items) { has(o.name[lang]); has(o.plain![lang]); expect(h).not.toContain(o.memory[lang]); has(`ashore/img/item-${o.id}.webp`); }
    for (const o of site.contact) has(`href="${o.url}"`); has(`href="${site.me.repo}"`); has(site.copy.siteText![lang].trim()); has(`?lang=${lang}`); for (const [id, to] of [['rewrite', 'arcade/#rewrite'], ['learning-ros2', 'workshop/#learning-ros2']] as const) expect(h.includes(to), id).toBe(site.works.some((w) => w.id === id)); has('img/table.webp');
    for (const s of site.skills) { expect(h).not.toContain(s.intro[lang]); expect(h).not.toContain(s.cares[lang]); }
  }
});
test('文章：分三类，标题下写着相关的那一件，点过去就是它；说不出相关什么的不写', () => {
  const list = html('ashore/writing/'), en = html('ashore/en/writing/'); expect(list).toContain('>随笔</a>'); expect(list).toContain('>论文</a>'); expect(en).toContain('>Notes</a>'); expect(en).toContain('>Essays</a>'); expect(list).not.toMatch(/漂流瓶|短文/); expect(list).toContain('img/table.webp');
  const concerns = (id: string, lang = '') => /data-concerns[^>]*>(.*?)<\/p>/.exec(html(`ashore/${lang}writing/${id}/`))?.[1];
  expect(concerns('loop')).toMatch(/^相关： <a href="[^"]*ashore\/record-shop\/">唱片<\/a>$/); expect(concerns('heads', 'en/')).toMatch(/^Related: <a href="[^"]*workshop\/#induction-heads">Induction Heads in GPT-2 Small/); expect(concerns('kotori')).toContain('anime-room/#kotori'); expect(concerns('lately')).toBeUndefined();
});
test('只看哪一类，由网址末尾定；不认识的就是全部', () => {
  const kinds = ['note', 'paper']; expect(['#paper', '#note', '', '#post', '#%E0%A4%A'].map((h) => chosen(kinds, h))).toEqual(['paper', 'note', '', '', '']);
});
