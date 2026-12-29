import { expect, test } from 'vitest';
import { unread } from '../../src/state/bottles.ts';
import { fresh } from '../../src/state/progress.ts';
import { clearProgress, loadProgress, saveProgress } from '../../src/state/save.ts';
import { content } from './fixture.ts';

const c = content();
const mem = (text: string | null) => ({ getItem: () => text, setItem() {}, removeItem() {} }) as unknown as Storage;
const box = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage; };

test('存进去能原样读回来', () => {
  const s = box(), p = { ...fresh(), started: true, seen: ['work:a'], keys: ['shop-key'], lang: 'en' as const, sound: true, paint: false };
  saveProgress(p, s); expect(loadProgress(c, s)).toEqual(p);
});
test('没有存档就从头开始', () => expect(loadProgress(c, mem(null))).toEqual(fresh()));
test('没有存储也能玩', () => { expect(loadProgress(c, null)).toEqual(fresh()); expect(() => saveProgress(fresh(), null)).not.toThrow(); });
test.each(['{oops', 'null', '[]', '7', '{"v":9}'])('损坏的存档从头开始：%s', (s) => expect(loadProgress(c, mem(s))).toEqual(fresh()));
test('字段类型不对时用默认值', () =>
  expect(loadProgress(c, mem('{"v":1,"seen":"work:a","keys":[1],"lang":"fr","paint":"no","started":1}'))).toEqual(fresh()));
test('存储不可用时不抛错', () => {
  const bad = { getItem() { throw new Error(); }, setItem() { throw new Error(); } } as unknown as Storage;
  expect(loadProgress(c, bad)).toEqual(fresh()); expect(() => saveProgress(fresh(), bad)).not.toThrow();
});
test('忽略不认识的条目', () => {
  const p = loadProgress(c, mem(JSON.stringify({ ...fresh(), seen: ['work:a', 'work:gone'], keys: ['gone'] })));
  expect(p.seen).toEqual(['work:a']); expect(p.keys).toEqual([]);
});
test('重新开始保留语言和设置', () =>
  expect(clearProgress({ ...fresh(), started: true, seen: ['work:a'], lang: 'en', sound: true }, null)).toEqual({ ...fresh(), lang: 'en', sound: true }));
test('旧存档没有瓶子字段，照样能读', () =>
  expect(loadProgress(c, mem('{"v":1,"started":true,"seen":[],"keys":["shop-key"]}'))).toMatchObject({ keys: ['shop-key'], bottles: [], read: [] }));
test('删掉的瓶子不留在存档里，也不算未读', () => {
  const p = loadProgress(c, mem(JSON.stringify({ ...fresh(), bottles: ['gone', 'first'], read: ['gone'] })));
  expect(p.bottles).toEqual(['first']); expect(p.read).toEqual([]); expect(unread(p)).toBe(1);
});
test('没收到却说读过，不作数', () => expect(loadProgress(c, mem(JSON.stringify({ ...fresh(), read: ['first'] }))).read).toEqual([]));
test('旧存档没有去过的地点，读成空的；没有了的地点去掉', () => {
  expect(loadProgress(c, mem('{"v":1,"started":true,"seen":["work:a"],"keys":[]}'))).toMatchObject({ seen: ['work:a'], visited: [] });
  expect(loadProgress(c, mem(JSON.stringify({ ...fresh(), visited: ['cellar', 'gone'] }))).visited).toEqual(['cellar']);
});
test('没有 ended 的旧存档读成 false，写坏的也是；写了就留着', () => {
  const read = (ended?: unknown) => loadProgress(c, mem(JSON.stringify({ ...fresh(), ended }))).ended;
  expect([read(), read('yes'), read(1), read(true)]).toEqual([false, false, false, true]);
});
test('重新开始清掉 ended', () => expect(clearProgress({ ...fresh(), ended: true }, null).ended).toBe(false));
