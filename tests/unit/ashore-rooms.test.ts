import { expect, test } from 'vitest';
import { byline, count, paperOf, passages, rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Site, Talk, Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { PAPERS } from '../../src/rooms/papers.ts';

// The real rooms, with things of our own in them: what the owner puts on the walls may change without a word here
const site = validate(readContentDir('content')).content!, all = rooms(site);
const record: Work = { ...site.works[0]!, id: 'one', kind: 'album', room: 'record-shop', wall: 'west', featured: true, title: { zh: '一张', en: 'One' }, by: { zh: 'Lamp', en: 'Lamp' }, year: 2004 };
const talk = (...names: string[]): Talk => Object.fromEntries(names.map((n) => [n, { lines: [{ who: 'narr', zh: n, en: n }], choices: [] }]));

test('八间房，上下对齐', () => {
  expect(all.map((r) => r.place.id)).toEqual(['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room']);
  all.slice(4).forEach((r, i) => expect(r.place.over).toBe(all[i]!.place.id));
});
test('每间房都有看店的第一句话，长短放得下', () => {
  for (const r of all) { expect(r.hello.who, r.place.id).toBe(r.keeper.id); expect(r.hello.zh.length).toBeLessThanOrEqual(60); expect(r.hello.en.length).toBeLessThanOrEqual(130); }
});
test('作品先墙上，后其余；曲子只在编曲间；说到这间房的文章里没有论文，短文另外放', () => {
  const more: Site = { ...site, works: [{ ...record, id: 'spare', featured: false }, record, { ...record, id: 'two' }] };
  expect(rooms(more)[0]!.works.map((o) => o.id)).toEqual(['one', 'two', 'spare']); expect(rooms(more)[1]!.works).toEqual([]);
  expect(all.map((r) => r.tracks.length)).toEqual([0, 0, 0, 0, 0, 0, 0, site.tracks.length]);
  const t = { zh: '题', en: 'T' }, piece = { id: 'p', title: t, body: t }, written = rooms({ ...site, bottles: [{ ...piece, id: 'b', needs: { wall: 'record-shop' } }], thoughts: [piece], works: [{ ...record, kind: 'paper', room: 'contemplation', text: t }] });
  expect(written[0]!.related.map((o) => o.id)).toEqual(['b']); expect(written[5]!.related).toEqual([]); expect(written.map((r) => r.thoughts.map((o) => o.id))).toEqual([[], [], [], [], [], ['p'], [], []]);
});
test('件数：单位跟着东西走，英文分单复数，没有就不写', () => {
  const of = (kind: Work['kind'], n: number, lang: 'zh' | 'en') => count({ ...all[0]!, tracks: [], works: Array<Work>(n).fill({ ...record, kind }) }, lang, site);
  expect((['album', 'book', 'film', 'project', 'game', 'paper', 'anime'] as const).map((k) => of(k, 3, 'zh'))).toEqual(['3 张', '3 本', '3 部', '3 个', '3 个', '3 篇论文', '3 部']);
  expect(of('album', 3, 'en')).toBe('3 records'); expect(of('album', 1, 'en')).toBe('1 record'); expect(of('album', 0, 'zh')).toBe('');
  for (const r of all) { const n = r.works.length || r.tracks.length; expect(count(r, 'zh', site), r.place.id).toMatch(n ? new RegExp(`^${n} `) : /^$/); }
});
test('作者写成“……”就当没有作者', () => {
  expect(byline(record, 'zh')).toBe('Lamp　2004'); expect(byline(record, 'en')).toBe('Lamp, 2004');
  const w = record; expect(byline({ ...w, by: { zh: '……', en: '……' }, year: 2016 }, 'zh')).toBe('2016'); expect(byline({ ...w, by: { zh: '……', en: '…' }, year: undefined } as unknown as Work, 'en')).toBe('');
});
test('一般只搬第一段，项目搬三段', () => {
  const one = talk('start', 'how', 'more', 'state'), more: Site = { ...site, talks: { 'work:one': one } };
  expect(passages(more, record)).toEqual([one.start!.lines]); expect(passages(more, { ...record, kind: 'project' })).toEqual([one.start!.lines, one.how!.lines, one.state!.lines]);
});
test('没有封面时，颜色和游戏里那一件相同；没上墙的接着往下轮', () => {
  const p = PAPERS['record-shop:west']!; const works = [record, { ...record, id: 'spare', featured: false }, { ...record, id: 'two' }, { ...record, id: 'three' }], more: Site = { ...site, works };
  expect(works.map((w) => p.indexOf(paperOf(more, w)))).toEqual([0, 3 % p.length, 1, 2]);
  for (const o of site.places) for (const wall of o.walls) expect(PAPERS[`${o.id}:${wall.id}`], `${o.id}:${wall.id}`).toBeTruthy();
});
test('看店的开场没有自己说的话：说出是哪个文件，不是生成网页时才报错', () => {
  const files = readContentDir('content') as Record<string, Record<string, Talk>>, talks = files['talks/bookshop.yaml']!, start = talks.keeper!.start!;
  talks.keeper = { ...talks.keeper!, start: { ...start, lines: [{ who: 'narr', zh: '没有人说话。', en: 'Nobody speaks.' }] } };
  expect(validate(files).errors.join('\n')).toMatch(/talks\/bookshop\.yaml.*keeper.*start.*索引/);
});
