import { expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import type { SiteWork } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { files } from './fixture.ts';

// What only the pages under ashore/ know about a thing
const t = (s: string) => ({ zh: s, en: `${s} (en)` }), row = { label: t('原名'), text: t('甲乙') };
const work = (more: object) => { const f = files(); f['works/a.yaml'] = { ...f['works/a.yaml'], ...more }; return validate(f); };
const project = (more: object) => work({ kind: 'project', by: undefined, ...more });
const real = validate(readContentDir('content'));

test('平常话的几栏都读得出来，都不写也行', () => {
  const more = { added: '2026-12-29', plain: t('一句'), about: [t('是什么')], facts: [row], mine: t('喜欢') };
  expect(work(more).content!.works[0]).toMatchObject(more); expect(work({}).errors).toEqual([]);
  expect(project({ how: [t('怎么做')], state: [t('到哪')] }).content!.works[0]).toMatchObject({ how: [t('怎么做')], state: [t('到哪')] });
});
test('added 要是一个真有的日子，写错了说出是哪个文件', () => {
  for (const added of ['2026-12', '2026-02-30', '2026-13-01', '昨天', 2026]) expect(work({ added }).errors.join('\n'), String(added)).toMatch(/works\/a\.yaml: added .*年月日/);
});
test('没写 added 的，按文件名提醒；没写“我的话”的，合起来提醒一次', () => {
  const said = work({}).warnings.join('\n'); expect(said).toMatch(/works\/a\.yaml.*added/); expect(said).toMatch(/我的话.*\ba\b/);
  expect(work({ added: '2026-12-29', mine: t('喜欢') }).warnings.join('\n')).not.toMatch(/added|我的话/);
});
test('只有项目写得了 how 和 state；about 不超过四句', () => {
  expect(work({ how: [t('x')] }).errors.join('\n')).toMatch(/works\/a\.yaml: how .*项目/); expect(work({ state: [t('x')] }).errors.join('\n')).toMatch(/works\/a\.yaml: state .*项目/);
  expect(work({ about: Array(5).fill(t('x')) }).errors.join('\n')).toMatch(/works\/a\.yaml: about/); expect(work({ about: [] }).errors.join('\n')).toMatch(/works\/a\.yaml: about/);
});
test('不写对话也行：说那一句介绍，有外链就能去看，总能走开', () => {
  const start = (more: object) => work({ talk: undefined, ...more }).content!.talks['work:a']!.start!;
  expect(start({}).lines).toEqual([{ who: 'narr', ...t('一句') }]); expect(start({}).choices.map((c) => [!!c.links, !!c.end])).toEqual([[true, false], [false, true]]); expect(start({ links: [] }).choices.map((c) => !!c.end)).toEqual([true]);
});
test('关于和近况：关于一定要有；近况没有、空着，都当没写；日期要写全', () => {
  const f = files(); delete f['about.yaml']; expect(validate(f).errors.join('\n')).toMatch(/about\.yaml/);
  const now = (v: unknown) => validate({ ...files(), 'now.yaml': v }); expect(validate(files()).content!.now).toBeUndefined(); for (const v of [null, { updated: '2026-12-30', items: null }, { updated: '2026-12-30', items: [] }]) expect(now(v).content!.now).toBeUndefined();
  expect(now({ updated: '2026-12-30', items: [row] }).content!.now).toEqual({ updated: '2026-12-30', items: [row] }); expect(now({ updated: '2026-12', items: [row] }).errors.join('\n')).toMatch(/now\.yaml: updated .*年月日/);
  expect(validate({ ...files(), 'me.yaml': { name: 'Du' }, 'about.yaml': { text: { zh: '我是{name}', en: 'I’m {name}' } } }).content!.about.text.zh).toBe('我是Du');
});
test('现有的每一件：放上来的日期、说明和资料都有，资料不重复标题、作者、年份', () => {
  const works = real.content!.works as SiteWork[], bare = (w: SiteWork) => w.kind === 'paper' || /^……$/.test(w.by?.zh ?? '');
  expect(real.errors).toEqual([]);
  for (const w of works) {
    expect(w.added, w.id).toMatch(/^\d{4}-\d\d-\d\d$/); expect([!!w.about, !!w.facts], w.id).toEqual([!bare(w), !bare(w)]);
    for (const f of w.facts ?? []) for (const l of ['zh', 'en'] as const) expect([w.title[l], w.by?.[l], String(w.year)], `${w.id} ${f.label.zh}`).not.toContain(f.text[l]);
  }
  const bsi = works.find((w) => w.id === 'bsi'); if (bsi) { expect(bsi.about![0]!.zh).toContain('实验室'); expect(bsi.about![0]!.en).toMatch(/Lab/); }
});
