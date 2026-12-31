// What somebody who never played the game would stumble over must not be on the pages they get.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import type { Assets } from '../../src/ashore/Document.tsx';
import { pages } from '../../src/ashore/pages.tsx';
import { SECTIONS } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Lang } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, assets: Assets = { css: [], js: 'a.js', preload: [] }, ABOUT_THE_ISLAND = ['footIsland', 'siteText', 'island'];
const read = (dir: string): string => readdirSync(dir, { withFileTypes: true }).map((f) => (f.isDirectory() ? read(join(dir, f.name)) : /\.(?:tsx?|css|json)$/.test(f.name) ? readFileSync(join(dir, f.name), 'utf8') : '')).join('\n');
const own = new Set([...site.bottles, ...site.thoughts, ...site.posts].map((o) => o.id));                 // notes and long pieces are whatever they are

test('八个栏目的名字', () => {
  expect(SECTIONS.map((id) => site.copy[`in-${id}`])).toEqual([['唱片', 'Records'], ['书', 'Books'], ['电影', 'Films'], ['动漫', 'Anime'], ['游戏', 'Games'], ['项目', 'Projects'], ['论文', 'Essays'], ['我的曲子', 'My music']].map(([zh, en]) => ({ zh, en })));
});
test('界面文字里没有房间、靠岸、看店的这些说法，也不提结局那边的事', () => {
  for (const [key, o] of Object.entries(site.copy)) { expect(o.zh + o.en, key).not.toMatch(/船|航行|动力室|钥匙|内陆帝国|\b(?:ship|voyage|keys? to)\b/i); if (!ABOUT_THE_ISLAND.includes(key)) { expect(o.zh, key).not.toMatch(/房间|这间|上一间|下一间|靠岸|机器人/); expect(o.en, key).not.toMatch(/\brooms?\b|ashore|robot/i); } }
});
test('除了随笔和长文，没有一页有看店的、技能，和他们说的话', () => {
  const said: Record<Lang, Set<string>> = { zh: new Set(), en: new Set() }, plain = new Set([...site.works.flatMap((w) => [w.note, w.plain, w.mine, w.abstract, ...(w.about ?? []), ...(w.how ?? []), ...(w.state ?? [])]), ...site.items.map((o) => o.plain)].flatMap((o) => (o ? [o.zh, o.en] : [])));
  for (const talk of Object.values(site.talks)) for (const node of Object.values(talk)) for (const l of node.lines) for (const lang of ['zh', 'en'] as const) if (![...plain].some((s) => s.includes(l[lang]))) said[lang].add(l[lang]);
  for (const s of site.skills) for (const lang of ['zh', 'en'] as const) { said[lang].add(s.intro[lang]); said[lang].add(s.cares[lang]); }
  expect(said.zh.size).toBeGreaterThan(300);
  const long = (s: string, lang: Lang) => s.length >= (lang === 'zh' ? 6 : 14);
  for (const p of pages(site, '')) {
    if (own.has(/writing\/([^/]+)\/$/.exec(p.path)?.[1] ?? '')) continue;
    const lang: Lang = p.path.startsWith('ashore/en/') ? 'en' : 'zh', html = p.render(assets).replaceAll('&#39;', "'").replaceAll('&quot;', '"').replaceAll('&amp;', '&');
    for (const s of said[lang]) if (long(s, lang) && html.includes(s)) throw new Error(`${p.path}: ${s}`);
    for (const o of site.keepers) if (html.includes(`>${o.name[lang]}<`)) throw new Error(`${p.path}: ${o.name[lang]}`);
  }
});
test('ashore.yaml 里每一条都有地方用；public/ashore/img 里每张图都有页面用', () => {
  const code = read('src/ashore'), made = new RegExp(`^(?:in|says|one|kind|part)-`), used = pages(site, '').map((p) => p.render(assets)).join('');
  for (const key of Object.keys(site.copy)) if (!made.test(key)) expect(code, key).toMatch(new RegExp(`'${key}'|copy\\.${key}\\b`));
  for (const f of readdirSync('public/ashore/img')) expect(used + code, f).toContain(`ashore/img/${f}`);
});
