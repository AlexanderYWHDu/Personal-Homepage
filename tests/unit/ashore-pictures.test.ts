import { statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { rooms } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!, KB = 1024;
const size = (name: string) => statSync(`public/ashore/img/${name}`, { throwIfNoEntry: false })?.size ?? NaN;      // NaN fails every comparison

test('每个栏目两张画面都在，大小合适；改了房间就重跑 scripts/ashore-pictures.mjs', () => {
  for (const { place: { id } } of rooms(site)) { expect(size(`${id}.webp`), id).toBeLessThan(400 * KB); expect(size(`${id}.jpg`), id).toBeLessThan(300 * KB); }
});
test('桌子的画都在：宽的不超过 450 KB，手机的不超过 250 KB', () => {
  expect(size('desk.webp')).toBeLessThan(450 * KB); expect(size('desk-tall.webp')).toBeLessThan(250 * KB); expect(size('home.jpg')).toBeLessThan(300 * KB);
  expect(size('table.webp')).toBeLessThan(120 * KB); expect(size('island.webp')).toBeLessThan(30 * KB);
});
test('四件东西都有画', () => { for (const o of site.items) expect(size(`item-${o.id}.webp`), o.id).toBeLessThan(80 * KB); });
