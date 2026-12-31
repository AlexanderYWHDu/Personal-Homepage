import { expect, test } from 'vitest';
import { byline, clearer, lead, paperOf, rooms, SECTIONS, total } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import type { Site, SiteWork, Work } from '../../src/content/types.ts';
import { validate } from '../../src/content/validate.ts';
import { PAPERS } from '../../src/rooms/papers.ts';

// The real rooms, with things of our own in them: what the owner puts on the walls may change without a word here
const site = validate(readContentDir('content')).content!, all = rooms(site);
const record: SiteWork = { ...site.works[0]!, id: 'one', kind: 'album', room: 'record-shop', wall: 'west', featured: true, title: { zh: '一张', en: 'One' }, by: { zh: 'Lamp', en: 'Lamp' }, year: 2004 };


test('八个栏目：先是喜欢的，再是自己做的；以后开的新房间接在后面，锁着的不算', () => {
  expect(all.map((r) => r.place.id)).toEqual(SECTIONS); expect(SECTIONS).toEqual(['record-shop', 'bookshop', 'screening-room', 'anime-room', 'arcade', 'workshop', 'contemplation', 'composition-room']);
  const shop = site.places.find((p) => p.id === 'record-shop')!, more = rooms({ ...site, places: [{ ...shop, id: 'attic' }, { ...shop, id: 'shut', open: false }, ...site.places] }); expect(more.map((r) => r.place.id)).toEqual([...SECTIONS, 'attic']);
});
test('作品先墙上，后其余；曲子只在编曲间；相关的随笔里没有论文，有思维阁那几篇', () => {
  const more: Site = { ...site, works: [{ ...record, id: 'spare', featured: false }, record, { ...record, id: 'two' }] };
  expect(rooms(more)[0]!.works.map((o) => o.id)).toEqual(['one', 'two', 'spare']); expect(rooms(more)[1]!.works).toEqual([]);
  expect(all.map((r) => r.tracks.length)).toEqual([0, 0, 0, 0, 0, 0, 0, site.tracks.length]); expect(total({ ...all[0]!, works: [record, record], tracks: site.tracks })).toBe(2 + site.tracks.length);
  const t = { zh: '题', en: 'T' }, piece = { id: 'p', title: t, body: t }, written = rooms({ ...site, bottles: [{ ...piece, id: 'b', needs: { wall: 'record-shop' } }], thoughts: [piece], works: [{ ...record, kind: 'paper', room: 'contemplation', text: t }] });
  expect(written[0]!.related.map((o) => o.id)).toEqual(['b']); expect(written[6]!.related.map((o) => o.id)).toEqual(['p']);
});
test('一句话：有平常话就用它，没有就用游戏里那句', () => { expect(lead({ ...record, note: { zh: '甲', en: 'a' } }, 'zh')).toBe('甲'); expect(lead({ ...record, note: { zh: '甲', en: 'a' }, plain: { zh: '乙', en: 'b' } }, 'en')).toBe('b'); });
test('作者写成“……”就当没有作者', () => {
  expect(byline(record, 'zh')).toBe('Lamp　2004'); expect(byline(record, 'en')).toBe('Lamp, 2004');
  const w = record; expect(byline({ ...w, by: { zh: '……', en: '……' }, year: 2016 }, 'zh')).toBe('2016'); expect(byline({ ...w, by: { zh: '……', en: '…' }, year: undefined } as unknown as Work, 'en')).toBe('');
});
test('没有封面时，颜色和游戏里那一件相同；没上墙的接着往下轮', () => {
  const p = PAPERS['record-shop:west']!; const works = [record, { ...record, id: 'spare', featured: false }, { ...record, id: 'two' }, { ...record, id: 'three' }], more: Site = { ...site, works };
  expect(works.map((w) => p.indexOf(paperOf(more, w)))).toEqual([0, 3 % p.length, 1, 2]);
  for (const o of site.places) for (const wall of o.walls) expect(PAPERS[`${o.id}:${wall.id}`], `${o.id}:${wall.id}`).toBeTruthy();
});
test('小封面上的字也看得清：每种纸色和它的墨色都不低于 4.5', () => {
  const bright = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => { const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255; return sum + k * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); }, 0);
  for (const o of Object.values(PAPERS).flat()) { const [a, b] = [bright(clearer(o)), bright(o.ink)].sort((x, y) => y - x) as [number, number]; expect((a + 0.05) / (b + 0.05), o.paper).toBeGreaterThanOrEqual(4.5); }
});
