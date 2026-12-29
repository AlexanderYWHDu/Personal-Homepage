import { expect, test } from 'vitest';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { cards } from '../../src/ui/cards.ts';
import { content, files } from './fixture.ts';

test('展柜先放没上墙的作品，再放展柜文件里的；墙上的不重复', () => {
  const f = files();
  f['works/b.yaml'] = { ...files()['works/a.yaml'], id: 'b', featured: false, title: { zh: '乙', en: 'B' }, image: 'b.jpg' };
  f['shelves/shop.yaml'] = { x: [{ name: { zh: '丙', en: 'C' }, image: 'c.jpg' }, { name: { zh: '丁', en: 'D' } }] };
  f['places.yaml'][1].walls.push({ id: 'east', slots: 1, browse: 'y' }); f['works/a.yaml'].wall = 'west'; f['works/b.yaml'].wall = 'west';
  f['works/c.yaml'] = { ...f['works/b.yaml'], id: 'c', wall: 'east' };
  const c = validate(f).content!;
  expect(cards(c, 'shop:y', 'zh')).toHaveLength(1);                                   // the other wall keeps its own
  expect(cards(c, 'shop:x', 'zh')).toEqual([{ name: '《乙》', image: '/covers/b.jpg', talk: 'work:b' }, { name: '丙', image: '/shelves/c.jpg' }, { name: '丁' }]);
  expect(cards(c, 'shop:x', 'en').map((o) => o.name)).toEqual(['B', 'C', 'D']);
});
test('没有柜子的地方没有卡片', () => expect(cards(content(), 'shore:sea', 'zh')).toEqual([]));
test('柜子的话不说里面是空的，因为迟早会有东西', () => {
  const c = validate(readContentDir('content')).content!;
  for (const p of c.places) for (const w of p.walls) if (p.open) expect(JSON.stringify(c.talks[`${p.id}:${w.browse}`])).not.toMatch(/空|empty|blank/i);
});
