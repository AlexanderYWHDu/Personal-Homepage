import { existsSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, KB = 1024;
const size = (name: string) => statSync(`public/ashore/img/${name}`, { throwIfNoEntry: false })?.size ?? NaN;      // NaN fails every comparison

test('每间房三张画面都在，大小合适；改了房间就重跑 scripts/ashore-pictures.mjs', () => {
  for (const { place: { id } } of rooms(site)) { expect(size(`${id}.webp`), id).toBeLessThan(400 * KB); expect(size(`${id}.jpg`), id).toBeLessThan(300 * KB); }
  const home = ['sky', 'sea', ...rooms(site).map((r) => `${r.place.id}-small`)].reduce((sum, name) => sum + size(`${name}.webp`), 0); expect(home).toBeLessThan(900 * KB); expect(size('home.jpg')).toBeLessThan(300 * KB);
});
test('四件东西都有画', () => { for (const o of site.items) expect(size(`item-${o.id}.webp`), o.id).toBeLessThan(80 * KB); });

test('休止打拍子的画面在，八格一样大，不超过 120 KB', () => {
  const at = 'public/ashore/img/rest.webp'; expect(existsSync(at)).toBe(true); expect(size('rest.webp')).toBeLessThan(120 * KB);
  const b = readFileSync(at), extended = b.toString('latin1', 12, 16) === 'VP8X';
  expect(extended ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]).toEqual([8 * 220, 330]);
});
