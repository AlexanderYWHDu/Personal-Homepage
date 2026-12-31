import { expect, test } from 'vitest';
import desk from '../../src/ashore/desk.json';
import { SECTIONS } from '../../src/ashore/rooms.ts';
import { fewer, hull, within, type Point } from '../../src/desk/hull.ts';
import { leaning } from '../../src/desk/records.ts';
import { files } from './fixture.ts';
import { validate } from '../../src/content/validate.ts';

const SQUARE: Point[] = [[0, 0], [4, 0], [4, 4], [0, 4]], bounds = (r: Point[]) => { const x = r.map((p) => p[0]), y = r.map((p) => p[1]); return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)] as const; };
const shapes = Object.entries(desk) as unknown as [string, { width: number; height: number; things: Record<string, { hit: Point[]; tag: Point; at: Point }> }][];

test('外框：里面的点、边上的点、重复的点都不算角', () => {
  expect(hull([[2, 2], ...SQUARE, [2, 0], [4, 4], [1, 3]])).toEqual([[0, 0], [4, 0], [4, 4], [0, 4]]);
  expect(hull([[0, 0], [1, 1], [2, 2]])).toEqual([[0, 0], [2, 2]]); expect(hull([[1, 1], [1, 1]])).toEqual([[1, 1]]); expect(hull([])).toEqual([]);
});
test('点在不在框里，正着反着画都一样；一条线里没有东西', () => {
  for (const ring of [SQUARE, [...SQUARE].reverse()]) { expect(within([2, 2], ring)).toBe(true); expect(within([0, 2], ring)).toBe(true); expect(within([5, 2], ring)).toBe(false); }
  expect(within([1, 1], [[0, 0], [2, 2]])).toBe(false);
});
test('角太多就去掉最不要紧的', () => { expect(fewer([[0, 0], [2, -0.01], [4, 0], [4, 4], [0, 4]], 4)).toEqual(SQUARE); expect(fewer(SQUARE, 2)).toHaveLength(3); });

for (const [shape, { things }] of shapes) test(`画（${shape}）：八个栏目各有一样东西，点它看得见的地方去的是它自己，标签不出画`, () => {
  const all = Object.entries(things); expect(all.map(([name]) => name).sort()).toEqual([...SECTIONS].sort());
  for (const [name, { hit, tag, at }] of all) {
    expect(all.filter(([, o]) => within(at, o.hit)).at(-1)![0], name).toBe(name);             // the last one is on top
    for (const n of [...hit.flat(), ...at]) { expect(n, name).toBeGreaterThanOrEqual(0); expect(n, name).toBeLessThanOrEqual(100); }
    for (const n of tag) { expect(n, name).toBeGreaterThan(2); expect(n, name).toBeLessThan(98); }
  }
});
test('竖的那张里，八样东西互不重叠', () => {
  const all = Object.entries(desk.tall.things as unknown as Record<string, { hit: Point[] }>);
  all.forEach(([a, { hit }], i) => all.slice(i + 1).forEach(([b, o]) => { const p = bounds(hit), q = bounds(o.hit); expect(p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] || q[3] <= p[1], `${a} ${b}`).toBe(true); }));
});
test('桌上靠墙的两张，是唱片那一栏最前面的两张；换了、没了，跟着变', () => {
  const like = validate(files()).content!.works[0]!, album = (id: string, more: object = {}) => ({ ...like, id, kind: 'album' as const, room: 'record-shop', featured: true, ...more });
  const ids = (l: Parameters<typeof leaning>[0]) => leaning(l).map((w) => w.id);
  expect(ids([album('a', { kind: 'book' }), album('b'), album('c', { featured: false }), album('d'), album('e')])).toEqual(['b', 'd']); expect(ids([album('b')])).toEqual(['b']); expect(ids([])).toEqual([]);
});
