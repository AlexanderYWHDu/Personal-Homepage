import { expect, test } from 'vitest';
import { byline, count, paperOf, passages, rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Site, Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { PAPERS } from '../../src/rooms/papers.ts';

const site = validate(readContentDir('content')).content!, all = rooms(site), work = (id: string) => site.works.find((w) => w.id === id)!;

test('八间房，上下对齐', () => {
  expect(all.map((r) => r.place.id)).toEqual(['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room']);
  all.slice(4).forEach((r, i) => expect(r.place.over).toBe(all[i]!.place.id));
});
test('每间房都有看店的第一句话，长短放得下', () => {
  for (const r of all) { expect(r.hello.who, r.place.id).toBe(r.keeper.id); expect(r.hello.zh.length).toBeLessThanOrEqual(60); expect(r.hello.en.length).toBeLessThanOrEqual(130); }
});
test('作品先墙上，后其余；曲子只在编曲间；说到这间房的文章里没有论文', () => {
  const w = work('koibito-e'), more: Site = { ...site, works: [{ ...w, id: 'spare', featured: false }, ...site.works] };
  expect(rooms(more)[0]!.works.map((o) => o.id)).toEqual(['koibito-e', 'ants-from-up-there', 'the-unattended', 'spare']);
  expect(all.map((r) => r.tracks.length)).toEqual([0, 0, 0, 0, 0, 0, 0, site.tracks.length]);
  expect(all[0]!.related.map((o) => o.id)).toEqual(expect.arrayContaining(['loop', 'three-records'])); expect(all[5]!.related.some((o) => o.kind === 'paper')).toBe(false); expect(all[5]!.related.some((o) => o.kind === 'thought')).toBe(true);
});
test('件数：单位跟着东西走，英文分单复数，没有就不写', () => {
  expect(all.map((r) => count(r, 'zh', site))).toEqual(['3 张', '4 本', '2 部', '3 个', '6 个', '3 篇论文', '3 部', '6 首']);
  expect(count(all[0]!, 'en', site)).toBe('3 records'); expect(count({ ...all[0]!, works: all[0]!.works.slice(0, 1) }, 'en', site)).toBe('1 record'); expect(count({ ...all[0]!, works: [] }, 'zh', site)).toBe('');
});
test('作者写成“……”就当没有作者', () => {
  expect(byline(work('koibito-e'), 'zh')).toBe('Lamp　2004'); expect(byline(work('koibito-e'), 'en')).toBe('Lamp, 2004');
  const w = work('the-unattended'); expect(byline({ ...w, by: { zh: '……', en: '……' }, year: 2016 }, 'zh')).toBe('2016'); expect(byline({ ...w, by: { zh: '……', en: '…' }, year: undefined } as unknown as Work, 'en')).toBe('');
});
test('一般只搬第一段，项目搬三段', () => {
  expect(passages(site, work('yi-yi'))).toEqual([site.talks['work:yi-yi']!.start!.lines]);
  expect(passages(site, work('bsi'))).toEqual(['start', 'how', 'state'].map((n) => site.talks['work:bsi']![n]!.lines));
});
test('没有封面时，颜色和游戏里那一件相同；没上墙的接着往下轮', () => {
  const p = PAPERS['record-shop:west']!; expect(paperOf(site, work('ants-from-up-there'))).toBe(p[1]);
  const w = work('koibito-e'), more: Site = { ...site, works: [...site.works, { ...w, id: 'spare', featured: false }] }; expect(paperOf(more, more.works.at(-1)!)).toBe(p[0]);
  for (const o of site.places) for (const wall of o.walls) expect(PAPERS[`${o.id}:${wall.id}`], `${o.id}:${wall.id}`).toBeTruthy();
});
