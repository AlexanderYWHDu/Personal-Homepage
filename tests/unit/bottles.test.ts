import { expect, test } from 'vitest';
import { letter, onSand, readBottle, receive, unread } from '../../src/state/bottles.ts';
import { fresh, markSeen, takeKey } from '../../src/state/progress.ts';
import { content } from './fixture.ts';

const c = content();
const see = (...ids: string[]) => ids.reduce(markSeen, fresh());

test('没有条件的一开始就在，其余等条件', () => {
  const a = receive(c, fresh());
  expect(a.fresh).toEqual(['first']); expect(receive(c, a.progress).fresh).toEqual([]);
  expect(receive(c, takeKey(a.progress, 'shop-key')).progress.bottles).toEqual(['first', 'second']);
});
test('同时该来的一次收齐', () => expect(receive(c, takeKey(see('shop:x'), 'shop-key')).fresh).toEqual(['first', 'second', 'third']));
test('没收到的瓶子读不了；读过的不再算未读', () => {
  const p = receive(c, fresh()).progress;
  expect(readBottle(p, 'second')).toEqual(p); expect(unread(p)).toBe(1); expect(unread(readBottle(p, 'first'))).toBe(0);
  expect(readBottle(readBottle(p, 'first'), 'first').read).toEqual(['first']);
});
test('沙滩上最多六只，没读过的先摆', () => {
  const p = { ...fresh(), bottles: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], read: ['a', 'b', 'c'] };
  expect(onSand(p)).toEqual([true, true, true, true, true, false]);
  expect(onSand({ ...p, read: p.bottles })).toEqual(Array(6).fill(false));
  expect(onSand(fresh())).toEqual([]);
});
test('只写了一种语言的瓶子，另一种界面也读得到', () => {
  const b = c.bottles.find((o) => o.id === 'third')!;
  expect(letter(b, 'en')).toEqual({ text: '只有中文', lang: 'zh', only: true }); expect(letter(b, 'zh')).toEqual({ text: '只有中文', lang: 'zh', only: false });
});
