import { expect, test } from 'vitest';
import { validate } from '../../src/content/validate.ts';
import { files } from './fixture.ts';

const errs = (edit: (f: any) => void) => { const f = files(); edit(f); return validate(f).errors.join('\n'); };

test('合法内容没有错误', () => expect(validate(files()).errors).toEqual([]));
test('作品的对话登记为 work:<id>', () => expect(validate(files()).content!.talks['work:a']!.start!.lines).toHaveLength(3));
test('缺英文时指出文件和字段', () =>
  expect(errs(f => { delete f['works/a.yaml'].title.en; })).toMatch(/works\/a\.yaml.*title\.en/));
test('空字符串也算缺', () => expect(errs(f => { f['works/a.yaml'].note.zh = ' '; })).toMatch(/works\/a\.yaml.*note\.zh/));
test('跳转到不存在的节点', () =>
  expect(errs(f => { f['talks/shop.yaml'].keeper.start.choices[0] = { zh: '去', en: 'Go', go: 'nowhere' }; }))
    .toMatch(/talks\/shop\.yaml.*nowhere/));
test('对话必须有 start', () =>
  expect(errs(f => { f['talks/shop.yaml'].x = { other: f['talks/shop.yaml'].x.start }; })).toMatch(/talks\/shop\.yaml.*x.*start/));
test('选项可以通向地图', () =>
  expect(errs(f => { f['talks/shop.yaml'].door.start.choices[0] = { zh: '走', en: 'Go', map: true }; })).toBe(''));
test('选项只能有一个去向', () =>
  expect(errs(f => { f['talks/shop.yaml'].x.start.choices[0].go = 'start'; })).toMatch(/talks\/shop\.yaml.*choices/));
test('说话人不存在', () => expect(errs(f => { f['talks/shop.yaml'].keeper.start.lines[0].who = 'ghost'; })).toMatch(/ghost/));
test('房间不存在', () => expect(errs(f => { f['works/a.yaml'].room = 'attic'; })).toMatch(/works\/a\.yaml.*attic/));
test('钥匙不存在', () => expect(errs(f => { f['talks/shop.yaml'].keeper.start.choices[1].gives = 'no-key'; })).toMatch(/no-key/));
test('重点位超额', () =>
  expect(errs(f => { f['works/b.yaml'] = { ...files()['works/a.yaml'], id: 'b' }; })).toMatch(/shop.*2.*1/));
test('作品编号重复', () =>
  expect(errs(f => { f['works/b.yaml'] = { ...files()['works/a.yaml'], featured: false }; })).toMatch(/重复.*a/));
test('链接必须是 http 或 https', () =>
  expect(errs(f => { f['works/a.yaml'].links[0].url = 'javascript:alert(1)'; })).toMatch(/works\/a\.yaml.*links/));
test('没有封面只警告', () => {
  const f = files(); delete f['works/a.yaml'].image; const r = validate(f);
  expect(r.errors).toEqual([]); expect(r.warnings.join()).toMatch(/a.*封面/);
});
test('没有链接的作品不能有“放来听听”', () => expect(errs(f => { f['works/a.yaml'].links = []; })).toMatch(/works\/a\.yaml.*links/));
test('选项可以是转过身去', () => expect(errs(f => { f['talks/shore.yaml'].intro.start.choices.push({ zh: '转身', en: 'Turn', turn: true }); })).toBe(''));
test('作者可以只写一遍', () => expect(validate(files()).content!.works[0]!.by).toEqual({ zh: 'A', en: 'A' }));
test('作者也可以分语言写', () => {
  const f = files(); f['works/a.yaml'].by = { zh: '甲', en: 'A' };
  expect(validate(f).content!.works[0]!.by).toEqual({ zh: '甲', en: 'A' });
});
test('翻找处必须有对应的对话', () => expect(errs(f => { f['places.yaml'][1].browse = 'nope'; })).toBe('places.yaml: browse 对话不存在 shop:nope'));
test('翻找处有对话就行', () => expect(errs(f => { f['places.yaml'][1].browse = 'x'; })).toBe(''));
test('needs.seen 必须是存在的对话', () =>
  expect(errs(f => { f['talks/shop.yaml'].keeper.start.choices[1].needs = { seen: 'shop:nope' }; })).toMatch(/talks\/shop\.yaml.*needs\.seen 对话不存在 shop:nope/));
test('needs.hasKey 必须是存在的钥匙', () =>
  expect(errs(f => { f['talks/shop.yaml'].keeper.start.choices[1].needs = { hasKey: 'no-key' }; })).toMatch(/钥匙不存在 no-key/));
test('开放的房间，钥匙必须拿得到', () =>
  expect(errs(f => { f['talks/shop.yaml'].keeper.start.choices.pop(); })).toBe('places.yaml: shop 开放了，但没有任何对话给出 shop-key'));
test('开放的房间必须有钥匙', () =>
  expect(errs(f => { delete f['places.yaml'][1].key; })).toBe('places.yaml: shop 开放了，但没有写 key'));
test('每段话至少有一个总能选的选项，免得卡住', () =>
  expect(errs(f => { f['talks/shop.yaml'].x.start.choices[0].needs = { seen: 'shop:y' }; })).toMatch(/talks\/shop\.yaml: shop:x\.start 没有总能选的选项/));
test('instead 的条件和去处都要存在，而且只转一次', () => {
  const at = (instead: unknown, more = {}) => errs(f => { const k = f['talks/shop.yaml'].keeper; k.back = { ...k.start, ...more }; k.start = { ...k.start, instead }; });
  expect(at([{ needs: { seen: 'shop:keeper' }, go: 'back' }])).toBe('');
  expect(at([{ needs: { seen: 'shop:keeper' }, go: 'nope' }])).toMatch(/talks\/shop\.yaml.*instead\.0\.go 节点不存在 nope/);
  expect(at([{ needs: { hasKey: 'no-key' }, go: 'back' }])).toMatch(/instead\.0 钥匙不存在 no-key/);
  expect(at([{ needs: { seen: 'shop:nope' }, go: 'back' }])).toMatch(/instead\.0\.needs\.seen 对话不存在 shop:nope/);
  expect(at([{ go: 'back' }])).toMatch(/instead/);
  expect(at([{ needs: { seen: 'shop:x' }, go: 'back' }], { instead: [{ needs: { seen: 'shop:y' }, go: 'start' }] })).toMatch(/instead\.0\.go .*不能再换/);
});
