import { expect, test } from 'vitest';
import { allKeys, canGo, fresh, goneBelow, isLit, isReady, isStuck, itemsHeld, markSeen, meets, takeKey } from '../../src/state/progress.ts';
import { content, files, ship } from './fixture.ts';
import { validate } from '../../src/content/validate.ts';

const c = content();
const see = (...ids: string[]) => ids.reduce(markSeen, fresh());

test('同一把钥匙只拿一次', () => expect(takeKey(takeKey(fresh(), 'shop-key'), 'shop-key').keys).toEqual(['shop-key']));
test('同一段对话只记一次', () => expect(see('shop:x', 'shop:x').seen).toEqual(['shop:x']));
test('不改动传入的进度', () => { const p = fresh(); takeKey(markSeen(p, 'shop:x'), 'shop-key'); expect(p).toEqual(fresh()); });
test('有钥匙才点亮，岸边永远不点亮', () => {
  expect(isLit(c, fresh(), 'shop')).toBe(false);
  expect(isLit(c, takeKey(fresh(), 'shop-key'), 'shop')).toBe(true);
  expect(isLit(c, takeKey(fresh(), 'shop-key'), 'shore')).toBe(false);
});
test('看过 3 件且没有钥匙才算卡住，机器人和门不算', () => {
  expect(isStuck(c, see('shop:keeper', 'shop:door', 'shop:x', 'shop:y'), 'shop')).toBe(false);
  expect(isStuck(c, see('shop:x', 'shop:y', 'work:a'), 'shop')).toBe(true);
  expect(isStuck(c, takeKey(see('shop:x', 'shop:y', 'work:a'), 'shop-key'), 'shop')).toBe(false);
});
test('梯子、暗格和进门的话都不算看过的东西', () => expect(isStuck(c, see('cellar:ladder', 'shop:hatch', 'shop:arrive', 'shop:x'), 'shop')).toBe(false));
test('别处看过的东西不算进这间房', () => expect(isStuck(c, see('shop:x', 'shop:y', 'shore:sea'), 'shop')).toBe(false));
test('anyWork 只认这间房的作品', () => {
  expect(meets(c, see('shop:x'), { anyWork: 'shop' })).toBe(false);
  expect(meets(c, see('work:a'), { anyWork: 'shop' })).toBe(true);
  expect(meets(c, see('work:a'), { anyWork: 'locked' })).toBe(false);
});
test('多个条件要同时满足', () => {
  const needs = { anyWork: 'shop', lacksKey: 'shop-key' };
  expect(meets(c, see('work:a'), needs)).toBe(true);
  expect(meets(c, takeKey(see('work:a'), 'shop-key'), needs)).toBe(false);
  expect(meets(c, fresh())).toBe(true);
});
test('看过某样东西才满足 seen', () => {
  expect(meets(c, fresh(), { seen: 'shop:x' })).toBe(false);
  expect(meets(c, see('shop:x'), { seen: 'shop:x' })).toBe(true);
});
test('有了钥匙才满足 hasKey', () => {
  expect(meets(c, fresh(), { hasKey: 'shop-key' })).toBe(false);
  expect(meets(c, takeKey(fresh(), 'shop-key'), { hasKey: 'shop-key' })).toBe(true);
});
const been = (...ids: string[]) => ({ ...fresh(), visited: ids });
test('没下去过不知道有地下；到过一间只能点那一间，到过走廊都能点', () => {
  expect(goneBelow(c, been('shop'))).toBe(false); expect(goneBelow(c, been('cellar'))).toBe(true);
  const f = files(), extra = (id: string) => f['places.yaml'].push({ ...f['places.yaml'].at(-1), id, over: undefined }); extra('den'); extra('corridor');
  const d = validate(f).content!;
  expect(canGo(d, been('cellar'), 'cellar')).toBe(true); expect(canGo(d, been('cellar'), 'den')).toBe(false); expect(canGo(d, been('corridor'), 'den')).toBe(true);
  expect(canGo(d, been(), 'shop')).toBe(true); expect(canGo(d, been('corridor'), 'locked')).toBe(false);
});
test('集齐只算开着的房间', () => {
  expect(allKeys(c, fresh())).toBe(false); expect(allKeys(c, takeKey(fresh(), 'shop-key'))).toBe(true);
  expect(allKeys({ ...c, places: c.places.filter((p) => !p.key) }, fresh())).toBe(false);
  expect(meets(c, fresh(), { allKeys: true })).toBe(false); expect(meets(c, takeKey(fresh(), 'shop-key'), { allKeys: true })).toBe(true);
});
test('到过某地才满足 been', () => { expect(meets(c, fresh(), { been: 'cellar' })).toBe(false); expect(meets(c, been('cellar'), { been: 'cellar' })).toBe(true); });
test('看完一面墙、想起一件物品', () => {
  expect(meets(c, fresh(), { wall: 'shop' })).toBe(false);
  expect(meets(c, see('work:a'), { wall: 'shop' })).toBe(true);
  expect(meets(c, see('shore:sea'), { wall: 'shore' })).toBe(false);                 // nothing hangs there
  expect(meets(c, fresh(), { hasItem: 'x' })).toBe(false);
  expect(meets(c, see('shop:x'), { hasItem: 'x' })).toBe(true);
  expect(itemsHeld(c, see('shop:x')).map((o) => o.id)).toEqual(['x']);
});

const s = ship(), all = takeKey(fresh(), 'shop-key');
test('进不去的门，走过走廊也进不去；条件满足就进得去', () => {
  const p = { ...fresh(), visited: ['corridor'] }, full = { ...p, keys: all.keys };
  expect(canGo(s, p, 'aft')).toBe(false); expect(canGo(s, full, 'aft')).toBe(true); expect(canGo(s, full, 'fore')).toBe(false);
  expect([isReady(s, p, 'aft'), isReady(s, full, 'aft'), isReady(s, full, 'shop'), isReady(s, full, 'nowhere')]).toEqual([false, true, false, false]);
});
test('第九把钥匙不影响“集齐”：少一把房间钥匙，拿着它也不算齐；那扇门也不算点亮', () => {
  const odd = takeKey(fresh(), 'fore-key'); expect(allKeys(s, odd)).toBe(false); expect(allKeys(s, all)).toBe(true); expect(isLit(s, odd, 'fore')).toBe(false); expect(isReady(s, odd, 'fore')).toBe(true);
});
test('ended 条件只在到过结局后满足', () => { expect(meets(s, fresh(), { ended: true })).toBe(false); expect(meets(s, { ...fresh(), ended: true }, { ended: true })).toBe(true); });
test('没走过走廊，能开的门也能从地图上直接进；别的门不行', () => {
  const s = ship(), p = { ...fresh(), keys: ['shop-key'], visited: ['shop'] }; expect(isReady(s, p, 'aft')).toBe(true); expect(canGo(s, p, 'aft')).toBe(true);
  expect(canGo(s, p, 'corridor')).toBe(false); expect(canGo(s, p, 'fore')).toBe(false); expect(canGo(s, { ...p, keys: [] }, 'aft')).toBe(false);
});
