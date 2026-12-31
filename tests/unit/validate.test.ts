import { expect, test } from 'vitest';
import { validate } from '../../src/content/validate.ts';
import { content, files, shipFiles } from './fixture.ts';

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
test('重点位按墙数', () =>
  expect(errs(f => { f['works/b.yaml'] = { ...files()['works/a.yaml'], id: 'b' }; })).toMatch(/shop.*west.*2.*1/));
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
test('翻找处必须有对应的对话', () => expect(errs(f => { f['places.yaml'][1].walls[0].browse = 'nope'; })).toContain('places.yaml: browse 对话不存在 shop:nope'));
test('还没开放的地点，翻找处的对话可以先不写', () => {
  expect(errs(f => { f['places.yaml'][2].walls[0].browse = 'nope'; })).toBe('');
});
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

test('瓶子按文件名排', () => expect(content().bottles.map((b) => b.id)).toEqual(['first', 'second', 'third']));
test('瓶子正文可以只写一种语言，一种都没有就报错', () => {
  expect(content().bottles[2]!.body).toEqual({ zh: '只有中文' });
  expect(errs(f => { f['bottles/1.yaml'].body = {}; })).toMatch(/bottles\/1\.yaml.*body.*至少写一种语言/);
});
test('瓶子的日期：留空就是没写，整数年份照写', () => {
  const dated = (date: unknown) => { const f: any = files(); f['bottles/1.yaml'].date = date; const r = validate(f); expect(r.errors).toEqual([]); return r.content!.bottles[0]!.date; };
  expect(dated(null)).toBeUndefined(); expect(dated(2026)).toBe('2026'); expect(dated('2026.10')).toBe('2026.10');
});
test('日期写成 2026.10 会被读成 2026.1，要报错', () =>
  expect(errs(f => { f['bottles/1.yaml'].date = 2026.10; })).toMatch(/bottles\/1\.yaml.*date.*引号/));
test('瓶子编号不能重复，条件里的东西要存在', () => {
  expect(errs(f => { f['bottles/2.yaml'].id = 'first'; })).toMatch(/bottles\/2\.yaml.*重复 first/);
  expect(errs(f => { f['bottles/3.yaml'].needs = { hasItem: 'nope' }; })).toMatch(/bottles\/3\.yaml.*物品不存在 nope/);
  expect(errs(f => { f['bottles/3.yaml'].needs = { wall: 'attic' }; })).toMatch(/bottles\/3\.yaml.*地点不存在 attic/);
});
test('草稿只提醒', () => {
  const f = files(); f['bottles/1.yaml'].draft = true; const r = validate(f);
  expect(r.errors).toEqual([]); expect(r.warnings.join()).toContain('bottles/1.yaml: 还是草稿');
});
test('物品要有同名的对话', () => expect(errs(f => { f['items.yaml'][0].id = 'nope'; f['bottles/3.yaml'].needs = {}; })).toMatch(/items\.yaml.*对话不存在 shop:nope/));
test('展柜要对得上地点和翻找处', () => {
  expect(content().shelves['shop:x']).toHaveLength(1);
  expect(errs(f => { f['shelves/attic.yaml'] = { x: [] }; })).toMatch(/shelves\/attic\.yaml.*地点不存在 attic/);
  expect(errs(f => { f['shelves/shop.yaml'] = { y: [] }; })).toMatch(/shelves\/shop\.yaml.*没有叫 y 的展柜/);
});
test('没写展柜文件，或者文件是空的，展柜就是空的', () => {
  const f = files(); delete f['shelves/shop.yaml']; expect(validate(f).content!.shelves['shop:x']).toEqual([]);
  f['shelves/shop.yaml'] = { x: null }; expect(validate(f).content!.shelves['shop:x']).toEqual([]);
});
test('技能和属性最高 5', () => {
  expect(errs(f => { f['skills.yaml'][0].value = 6; })).toMatch(/skills\.yaml/);
  expect(errs(f => { f['stats.yaml'].mind = 6; })).toMatch(/stats\.yaml.*mind/);
});
test('一面墙不用写 wall，两面墙一定要写', () => {
  expect(content().works[0]!.wall).toBe('west');
  const two = (f: any) => { f['places.yaml'][1].walls.push({ id: 'east', slots: 1, browse: 'y' }); };
  expect(errs(two)).toMatch(/works\/a\.yaml.*wall/); expect(errs((f) => { two(f); f['works/a.yaml'].wall = 'east'; })).toBe('');
  expect(errs((f) => { f['works/a.yaml'].wall = 'north'; })).toMatch(/works\/a\.yaml.*没有叫 north 的墙/);
  expect(errs((f) => { f['works/a.yaml'].room = 'cellar'; })).toMatch(/works\/a\.yaml.*cellar.*没有墙/);
});
test('楼层不写就是地上', () => expect(content().places.map((p) => p.level)).toEqual(['ground', 'ground', 'ground', 'below']));
test('上下楼的去处要存在、要开放', () => {
  expect(errs((f) => { f['places.yaml'].at(-1).over = 'attic'; })).toMatch(/places\.yaml.*attic/);
  expect(errs((f) => { f['places.yaml'][1].over = 'cellar'; })).toMatch(/places\.yaml.*shop.*cellar/);
  expect(errs((f) => { f['talks/shop.yaml'].hatch.start.choices[0].enter = 'locked'; })).toMatch(/talks\/shop\.yaml.*locked/);
  expect(errs((f) => { f['talks/shop.yaml'].hatch.start.choices[0].enter = 'attic'; })).toMatch(/talks\/shop\.yaml.*attic/);
});
test('没有机器人的地点不要求钥匙', () => expect(errs((f) => { f['places.yaml'].push({ ...f['places.yaml'].at(-1), id: 'hall', over: undefined }); })).toBe(''));
test('论文不写对话也能用', () => {
  const f = files(), bare = (o: object) => { const { talk, image, by, ...rest } = files()['works/a.yaml']; return { ...rest, featured: false, ...o }; };
  f['works/p.yaml'] = bare({ id: 'p', kind: 'paper', abstract: { zh: '摘要全文', en: 'The abstract' } });
  f['papers/p.en.md'] = 'Whole text';
  const r = validate(f); expect(r.errors).toEqual([]);
  expect(r.content!.talks['work:p']!.abstract!.lines[0]!.zh).toBe('摘要全文');
  expect(r.content!.talks['work:p']!.start!.choices.map((o) => o.go ?? (o.read ? 'read' : o.links ? 'links' : 'end'))).toEqual(['abstract', 'read', 'links', 'end']);
  expect(r.content!.works.find((w) => w.id === 'p')!.text).toEqual({ en: 'Whole text' });
  delete f['works/p.yaml']; expect(validate(f).errors.join()).toMatch(/papers\/p\.en\.md/);
});
test('论文什么都没有，也还有话说', () => {
  const f = files(), { talk, image, by, ...rest } = files()['works/a.yaml'];
  f['works/p.yaml'] = { ...rest, id: 'p', kind: 'paper', featured: false, links: [] };
  expect(validate(f).content!.talks['work:p']!.start!.choices).toHaveLength(1);
});
test('作品可以不写对话，游戏里就用一句话的说明', () => {
  const f = files(); delete f['works/a.yaml'].talk; const got = validate(f);
  expect(got.errors).toEqual([]);
  expect(got.content!.talks[`work:${f['works/a.yaml'].id}`]!.start!.lines.map((l) => l.zh)).toEqual([f['works/a.yaml'].note.zh]);
});
test('没有全文就不能有“读全文”', () => expect(errs((f) => { f['works/a.yaml'].talk.start.choices.push({ zh: '读', en: 'Read', read: true }); })).toMatch(/works\/a\.yaml.*read/));
test('短文按文件名排，不能写条件', () => {
  const f = files(); f['thoughts/1.yaml'] = { id: 'why', title: { zh: '问', en: 'Q' }, body: { zh: '？' } };
  expect(validate(f).content!.thoughts.map((b) => b.id)).toEqual(['why']);
  f['thoughts/1.yaml'].needs = { hasKey: 'shop-key' }; expect(validate(f).errors.join()).toMatch(/thoughts\/1\.yaml.*needs/);
});
test('曲子可以一首都没有；编号不能重复，长度写成 分:秒', () => {
  const song = (o = {}) => ({ id: 's', title: { zh: '曲', en: 'S' }, file: 's.mp3', length: '1:05', ...o });
  expect(content().tracks).toEqual([]);
  const f = files(); f['tracks.yaml'] = [song()]; expect(validate(f).content!.tracks).toEqual([song()]);
  expect(errs((o) => { o['tracks.yaml'] = [song(), song()]; })).toMatch(/tracks\.yaml.*重复 s/);
  expect(errs((o) => { o['tracks.yaml'] = [song({ length: 65 })]; })).toMatch(/tracks\.yaml.*length/);
});
test('条件可以是集齐钥匙、到过某地', () => {
  const at = (needs: object) => errs((f) => { f['bottles/3.yaml'].needs = needs; });
  expect(at({ allKeys: true, been: 'cellar' })).toBe(''); expect(at({ been: 'attic' })).toMatch(/bottles\/3\.yaml.*attic/);
});
test('项目可以不写作者，别的作品不行', () => {
  expect(errs(f => { delete f['works/a.yaml'].by; })).toMatch(/works\/a\.yaml.*by/);
  expect(errs(f => { delete f['works/a.yaml'].by; f['works/a.yaml'].kind = 'project'; })).toBe('');
});
test('选项可以打开漂流瓶', () => expect(errs(f => { f['talks/shore.yaml'].intro.start.choices.push({ zh: '看', en: 'Look', bottles: true }); })).toBe(''));

const shipErrs = (edit: (f: any) => void) => { const f = shipFiles(); edit(f); return validate(f).errors.join('\n'); };
test('有条件才能进的地点，不用写 key', () => expect(shipErrs(() => {})).toBe(''));
test('{name} 换成 me.yaml 的名字，对话和瓶子都换', () => {
  const f = files(); f['me.yaml'].name = 'Ada'; f['talks/shop.yaml'].x.start.lines[0].zh = '写着 {name}。'; f['talks/shop.yaml'].x.start.choices[0].en = 'Bye, {name}'; f['bottles/1.yaml'].body = { zh: '我叫 {name}。', en: 'I’m {name}.' };
  const c = validate(f).content!; expect(c.talks['shop:x']!.start!.lines[0]!.zh).toBe('写着 Ada。'); expect(c.talks['shop:x']!.start!.choices[0]!.en).toBe('Bye, Ada'); expect(c.bottles[0]!.body).toEqual({ zh: '我叫 Ada。', en: 'I’m Ada.' });
});
test('没有对话给出的钥匙、把自己锁在里面的钥匙，都报错', () => {
  expect(shipErrs((f) => { delete f['talks/aft.yaml'].last; })).toMatch(/keys\.yaml.*fore-key/);
  expect(shipErrs((f) => { f['talks/fore.yaml'] = { last: f['talks/aft.yaml'].last }; delete f['talks/aft.yaml'].last; })).toMatch(/places\.yaml.*fore.*fore-key/);
});
test('地点的条件写错编号要报错', () => {
  expect(shipErrs((f) => { f['places.yaml'].at(-1).needs = { hasKey: 'nope' }; })).toMatch(/places\.yaml.*aft.*nope/);
  expect(shipErrs((f) => { f['places.yaml'].at(-1).before.until = { been: 'attic' }; })).toMatch(/places\.yaml.*aft.*attic/);
});
test('出发地要两种语言都写，日期要加引号；都不写也可以', () => {
  expect(errs((f) => { f['me.yaml'].from = { zh: '上海' }; })).toMatch(/me\.yaml.*from\.en/); expect(errs((f) => { f['me.yaml'].date = 2026.1; })).toMatch(/me\.yaml.*date/);
  expect(errs((f) => { f['me.yaml'].from = { zh: '甲', en: 'A' }; f['me.yaml'].date = '2026.10'; })).toBe(''); expect(errs((f) => { f['me.yaml'].from = null; f['me.yaml'].date = null; })).toBe('');
});
test('出发日期只写了空引号，等于没写', () => {
  for (const blank of ['', '  ']) { const f = files(); f['me.yaml'].date = blank; expect(validate(f).content!.me.date).toBeUndefined(); }
});
test('翻到最后一页也是一种去向', () => expect(errs((f) => { f['talks/shop.yaml'].x.start.choices.push({ zh: '翻', en: 'Turn', page: true }); })).toBe(''));
test('日期写到了月、日，就要是真有的；只写年、写到月都行', () => {
  const post = (date: string) => validate({ ...files(), 'posts/a.zh.md': { meta: { title: { zh: '题', en: 'T' }, date }, body: '字' } });
  for (const date of ['2027-02-30', '2027-13-01', '2027-13', '2027.2.30', '2027-01-32']) expect(post(date).errors.join('\n'), date).toMatch(/posts\/a\.zh\.md: date .*没有这一天/);
  for (const date of ['2027', '2027-02', '2027-02-28', '2028-02-29', '2027.1.5', '2027 年 1 月 5 日', '那年夏天']) expect(post(date).errors, date).toEqual([]);
  expect(errs((f) => { f['bottles/1.yaml'].date = '2026-02-30'; })).toMatch(/bottles\/1\.yaml: date/);
});
