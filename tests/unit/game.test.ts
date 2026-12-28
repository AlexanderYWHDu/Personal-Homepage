import { beforeEach, expect, test } from 'vitest';
import type { Work } from '../../src/content/types.ts';
import { createGame, type Game } from '../../src/game.ts';
import { files, content } from './fixture.ts';
import { validate } from '../../src/content/validate.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { options } from '../../src/dialogue/engine.ts';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage; };
let opened: string[], storage: Storage, g: Game;
const make = (lang = 'zh-CN') => createGame(content(), storage, (w: Work) => opened.push(w.id), lang);
const finish = () => { for (let i = 0; i < 20; i++) g.next(); };
const takeTheKey = () => { g.enter('shop'); g.open('work:a'); finish(); g.open('shop:keeper'); finish(); g.choose(1); };
beforeEach(() => { opened = []; storage = store(); g = make(); });

test('对话中途切换语言，停在原句', () => {
  g.open('work:a'); g.next(); const before = { s: g.session.value, h: g.history.value };
  g.setLang('en'); expect({ s: g.session.value, h: g.history.value }).toEqual(before); expect(g.lang.value).toBe('en');
});
test('读完一段才算看过', () => {
  g.open('work:a'); expect(g.progress.value.seen).toEqual([]); finish(); expect(g.progress.value.seen).toEqual(['work:a']);
});
test('只有一行的对话打开即算看过', () => { g.open('shop:x'); expect(g.progress.value.seen).toEqual(['shop:x']); });
test('没读到末行时 choose 无效', () => { g.open('shop:keeper'); const s = g.session.value; g.choose(0); expect(g.session.value).toEqual(s); });
test('条件不满足的选项选不了', () => { g.enter('shop'); g.open('shop:keeper'); finish(); g.choose(1); expect(g.progress.value.keys).toEqual([]); });
test('外链选项打开链接，但不结束对话', () => {
  g.open('work:a'); finish(); const s = g.session.value; g.choose(0); expect(opened).toEqual(['a']); expect(g.session.value).toEqual(s);
});
test('选了什么会记进历史', () => { g.open('shop:x'); g.choose(0); expect(g.history.value.at(-1)).toMatchObject({ talk: 'shop:x', choice: 0 }); expect(g.session.value).toBeNull(); });
test('拿到钥匙后播放点亮独白', () => {
  takeTheKey();
  expect(g.progress.value.keys).toEqual(['shop-key']); expect(g.justLit.value).toBe('shop'); expect(g.session.value?.talk).toBe('shop:lit');
});
test('通向地图的选项打开地图', () => {
  const f = files(); f['talks/shop.yaml'].door.start.choices[0] = { zh: '走', en: 'Go', map: true };
  g = createGame(validate(f).content!, storage, () => {}, 'zh'); g.enter('shop'); g.open('shop:door'); g.choose(0);
  expect(g.screen.value).toBe('map'); expect(g.session.value).toBeNull();
});
test('没开放或不存在的地点进不去', () => {
  g.enter('shop'); g.enter('locked'); g.enter('nowhere'); expect(g.place.value).toBe('shop');
});
test('首次进店机器人先开口，之后不再打扰', () => {
  g.enter('shop'); expect(g.session.value?.talk).toBe('shop:keeper'); finish(); g.choose(0);
  g.openMap(); g.enter('shop'); expect(g.session.value).toBeNull();
});
test('开场走完进入岸边', () => {
  g.start(); expect(g.screen.value).toBe('intro'); expect(g.session.value?.talk).toBe('shore:intro');
  finish(); g.choose(0); expect(g.screen.value).toBe('place'); expect(g.place.value).toBe('shore'); expect(g.progress.value.started).toBe(true);
});
test('跳过开场也到岸边', () => { g.start(); g.skipIntro(); expect(g.screen.value).toBe('place'); expect(g.place.value).toBe('shore'); expect(g.session.value).toBeNull(); });
test('进度自动存档，下次能继续', () => {
  takeTheKey(); g = make(); expect(g.screen.value).toBe('title'); g.resume(); expect(g.screen.value).toBe('map'); expect(g.progress.value.keys).toEqual(['shop-key']);
});
test('重新开始清空剧情，保留设置', () => {
  takeTheKey(); g.toggle('paint'); g.setLang('en'); g.restart();
  expect(g.progress.value).toMatchObject({ started: false, seen: [], keys: [], paint: false, lang: 'en' }); expect(g.history.value).toEqual([]); expect(g.screen.value).toBe('title');
});
test('历史最多 200 条', () => { for (let i = 0; i < 300; i++) g.open('shop:x'); expect(g.history.value).toHaveLength(200); });
test('语言跟随浏览器，非中文一律英文', () => { expect(make('zh-TW').lang.value).toBe('zh'); expect(make('fr').lang.value).toBe('en'); });
test('重新开始后，开场总在岸边', () => { g.enter('shop'); g.restart(); g.start(); expect(g.place.value).toBe('shore'); expect(g.view.value).toBe(0); });
test('开场选转身：到岸边，并请求转一次', () => {
  const f = files(); f['talks/shore.yaml'].intro.start.choices.push({ zh: '转身', en: 'Turn', turn: true });
  const h = createGame(validate(f).content!, storage, () => {}, 'zh');
  h.start(); h.choose(1);
  expect(h.screen.value).toBe('place'); expect(h.session.value).toBeNull(); expect(h.turns.value).toBe(1);
});
test('拿到钥匙时弹出提示，关掉后独白还在', () => {
  takeTheKey(); expect(g.panel.value).toBe('key'); expect(g.newKey.value).toBe('shop-key');
  g.panel.value = null; expect(g.session.value?.talk).toBe('shop:lit');
});
test('钥匙只提示一次', () => { takeTheKey(); g.panel.value = null; g.open('shop:keeper'); finish(); g.choose(1); expect(g.panel.value).toBeNull(); });

test('书里的钥匙只给一次，再翻只剩压痕', () => {
  const real = readContentDir('content') as Record<string, any>;
  real['places.yaml'].find((p: any) => p.id === 'bookshop').open = true;
  const c = validate(real).content!, h = createGame(c, storage, () => {}, 'zh');
  const read = () => { for (let i = 0; i < 20; i++) h.next(); return options(c, h.progress.value, h.session.value!); };
  const go = (to: string) => h.choose(read().find((o) => o.choice.go === to)!.index);
  h.enter('bookshop'); h.open('work:tractatus'); go('last');
  h.choose(read().find((o) => o.choice.gives)!.index);
  expect(h.progress.value.keys).toEqual(['bookshop-key']); expect(h.panel.value).toBe('key'); expect(h.session.value?.talk).toBe('bookshop:lit');
  h.panel.value = null; h.open('work:tractatus');
  expect(read().map((o) => o.choice.go)).not.toContain('last');
  go('empty'); expect(read().some((o) => o.choice.gives)).toBe(false);
  h.choose(read()[0]!.index);
  expect(h.progress.value.keys).toEqual(['bookshop-key']); expect(h.panel.value).toBeNull();
});
test('选项通向的一段话，也会随进度换', () => {
  const f = files(), k = f['talks/shop.yaml'].keeper;
  k.a = { ...k.start, instead: [{ needs: { seen: 'shop:x' }, go: 'b' }] }; k.b = { ...k.start };
  k.start = { ...k.start, choices: [{ zh: '问', en: 'Ask', go: 'a' }, ...k.start.choices] };
  const h = createGame(validate(f).content!, storage, () => {}, 'zh'), ask = () => { h.open('shop:keeper'); h.next(); h.choose(0); return h.session.value?.node; };
  expect(ask()).toBe('a'); h.open('shop:x'); expect(ask()).toBe('b');
});
