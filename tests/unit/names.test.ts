import { expect, test } from 'vitest';
import { fresh, takeKey } from '../../src/state/progress.ts';
import { placeName, thingName } from '../../src/ui/names.ts';
import { ship } from './fixture.ts';

const c = ship(), all = takeKey(fresh(), 'shop-key'), inside = { ...all, visited: ['aft'] }, both = takeKey(inside, 'fore-key');

test('两扇门：打开前都叫锁着的门，打开后各叫各的', () => {
  expect(['fore', 'aft'].map((id) => placeName(c, all, id, 'zh'))).toEqual(['锁着的门', '锁着的门']);
  expect(['fore', 'aft'].map((id) => placeName(c, inside, id, 'zh'))).toEqual(['锁着的门', '后舱']);
  expect(['fore', 'aft'].map((id) => placeName(c, both, id, 'en'))).toEqual(['前舱 (en)', '后舱 (en)']);
});
test('别的地点一直叫一个名字', () => expect(placeName(c, fresh(), 'shop', 'zh')).toBe('店'));
test('走廊里的牌子跟着变，别的东西照旧', () => {
  expect(thingName(c, all, 'corridor:aft', 'zh')).toBe('锁着的门'); expect(thingName(c, both, 'corridor:aft', 'zh')).toBe('后舱'); expect(thingName(c, both, 'corridor:fore', 'en')).toBe('前舱 (en)');
  expect(thingName(c, all, 'place:shop', 'zh')).toBe('店'); expect(thingName(c, all, 'aft:keeper', 'zh')).toBe('炉工'); expect(thingName(c, all, 'work:a', 'zh')).toBe('《甲》');
});
