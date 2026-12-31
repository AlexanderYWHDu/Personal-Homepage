import { beforeEach, expect, test } from 'vitest';
import type { Lang, Work } from '../../src/content/types.ts';
import { createGame, type Game } from '../../src/game.ts';
import { files, content, ship } from './fixture.ts';
import { validate } from '../../src/content/validate.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { options } from '../../src/dialogue/engine.ts';

const store = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) } as unknown as Storage; };
let opened: string[], storage: Storage, g: Game;
const make = (lang: Lang = 'zh') => createGame(content(), storage, (w: Work) => opened.push(w.id), lang);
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
test('出门回到岸边，面朝那几栋房子', () => {
  const f = files(); f['talks/shop.yaml'].door.start.choices[0] = { zh: '走', en: 'Go', enter: 'shore' };
  g = createGame(validate(f).content!, storage, () => {}, 'zh'); g.enter('shop'); g.open('shop:door'); g.choose(0);
  expect(g.screen.value).toBe('place'); expect(g.place.value).toBe('shore'); expect(g.view.value).toBe(1);
});
test('路上要走一会儿：到了才算进门，路上不能再点别的；中途打开地图就不去了', () => {
  let arrive = () => {}; const asked: string[] = []; g.enter('shop'); finish(); g.choose(0);
  g.way = (to, done) => { asked.push(to); arrive = done; return true; };
  g.enter('cellar'); expect(asked).toEqual(['cellar']); expect(g.place.value).toBe('shop'); expect(g.going.value).toBe(true); expect(g.session.value).toBeNull();
  g.touch('shop:x'); g.enter('shore'); expect(g.session.value).toBeNull(); expect(asked).toEqual(['cellar']);
  arrive(); expect(g.place.value).toBe('cellar'); expect(g.going.value).toBe(false); arrive(); expect(g.place.value).toBe('cellar');
  g.enter('shop'); g.openMap(); arrive(); expect(g.screen.value).toBe('map'); expect(g.place.value).toBe('cellar'); expect(g.going.value).toBe(false);
  g.enter('shop'); expect(g.place.value).toBe('shop'); expect(asked).toHaveLength(2);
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

test('旧进度该有的瓶子一次补齐，不弹提示', () => {
  storage.setItem('offshore.v1', JSON.stringify({ v: 1, started: true, seen: ['shop:x'], keys: ['shop-key'] })); g = make();
  expect(g.progress.value.bottles).toEqual(['first', 'second', 'third']); expect(g.notices.value).toEqual([]);
});
test('重新开始后，沙滩上又是最初那几只', () => { takeTheKey(); g.restart(); expect(g.progress.value.bottles).toEqual(['first']); expect(g.notices.value).toEqual([]); });
test('拿到钥匙，瓶子排在弹窗后面', () => {
  takeTheKey(); expect(g.panel.value).toBe('key'); expect(g.notices.value).toEqual([{ kind: 'bottle', id: 'second' }]);
});
test('看过一件物品：先说想起了它，再说漂来了瓶子', () => {
  g.enter('shop'); g.open('shop:x'); expect(g.notices.value).toEqual([{ kind: 'item', id: 'x' }, { kind: 'bottle', id: 'third' }]);
  g.openNotice(); expect(g.panel.value).toBe('items'); expect(g.chosen.value).toBe('x'); expect(g.notices.value).toHaveLength(1);
  g.openNotice(); expect(g.panel.value).toBe('bottles'); expect(g.bottle.value).toBe('third'); expect(g.progress.value.read).toEqual(['third']);
  g.dropNotice(); expect(g.notices.value).toEqual([]);
});
test('自己打开了那只瓶子，它的提示就撤掉', () => {
  g.enter('shop'); g.open('shop:x'); g.openBottles('third'); expect(g.notices.value).toEqual([{ kind: 'item', id: 'x' }]);
});
test('点房子进门，点柜子开展柜，点沙滩开漂流瓶', () => {
  g.touch('place:shop'); expect(g.place.value).toBe('shop');
  g.touch('shop:x'); expect(g.panel.value).toBe('collection'); expect(g.cabinet.value).toBe('shop:x'); expect(g.session.value?.talk).toBe('shop:x');
  g.panel.value = null; g.choose(0); g.touch('shop:x'); expect(g.panel.value).toBe('collection'); expect(g.session.value).toBeNull();
  g.enter('shore'); g.touch('shore:bottles'); expect(g.panel.value).toBe('bottles'); expect(g.bottle.value).toBeNull(); expect(g.session.value?.talk).toBe('shore:bottles');
  g.panel.value = null; g.touch('place:locked'); expect(g.place.value).toBe('shore');
});
test('点正在说话的东西是往下听', () => {
  g.enter('shop'); g.touch('shop:keeper'); expect(g.session.value).toMatchObject({ talk: 'shop:keeper', shown: 2 });
  g.touch('shop:y'); expect(g.session.value?.talk).toBe('shop:y');
});
test('开场选了去看瓶子：到岸边，并打开漂流瓶', () => {
  const f = files(); f['talks/shore.yaml'].intro.start.choices.push({ zh: '看', en: 'Look', bottles: true });
  const h = createGame(validate(f).content!, storage, () => {}, 'zh'); h.start(); h.choose(1);
  expect(h.screen.value).toBe('place'); expect(h.place.value).toBe('shore'); expect(h.panel.value).toBe('bottles'); expect(h.session.value).toBeNull();
});

test('第一次掀开先听，选了才下去；以后点了就下去', () => {
  g.enter('shop'); finish(); g.choose(0); g.touch('shop:hatch'); expect(g.place.value).toBe('shop'); expect(g.session.value?.talk).toBe('shop:hatch');
  g.choose(0); expect(g.place.value).toBe('cellar'); expect(g.session.value).toBeNull(); expect(g.progress.value.visited).toEqual(['shop', 'cellar']);
  g.touch('cellar:ladder'); expect(g.place.value).toBe('cellar'); g.choose(0); expect(g.place.value).toBe('shop');
  g.touch('shop:hatch'); expect(g.place.value).toBe('cellar'); g.touch('cellar:ladder'); expect(g.place.value).toBe('shop');
});
test('下面那间还没开放时，暗格只是说话', () => {
  const f = files(); f['places.yaml'].at(-1).open = false; f['talks/shop.yaml'].hatch.start.choices.shift(); f['talks/cellar.yaml'].ladder.start.choices.shift();
  const h = createGame(validate(f).content!, storage, () => {}, 'zh'); h.enter('shop'); h.open('shop:hatch'); h.choose(0); h.touch('shop:hatch');
  expect(h.place.value).toBe('shop'); expect(h.session.value?.talk).toBe('shop:hatch');
});
test('别的房间里叫 ladder 的东西只是说话', () => {
  const f = files(); f['talks/shop.yaml'].ladder = f['talks/shop.yaml'].y;
  const h = createGame(validate(f).content!, storage, () => {}, 'zh'); h.enter('shop'); h.touch('shop:ladder'); h.choose(0); h.touch('shop:ladder');
  expect(h.place.value).toBe('shop'); expect(h.session.value?.talk).toBe('shop:ladder');
});
test('没有机器人的地方，第一次进去也可以有一段话', () => {
  const f = files(); f['talks/cellar.yaml'].arrive = f['talks/shop.yaml'].y;
  const h = createGame(validate(f).content!, storage, () => {}, 'zh'); h.enter('cellar'); expect(h.session.value?.talk).toBe('cellar:arrive');
  h.choose(0); h.enter('shop'); h.enter('cellar'); expect(h.session.value).toBeNull();
});
test('从网址直接进来也算去过、算开始过，但不打招呼', () => {
  g.arrive('shop'); expect(g.progress.value).toMatchObject({ started: true, visited: ['shop'] }); expect(g.screen.value).toBe('place'); expect(g.session.value).toBeNull();
});

/** The room as it is, with papers and tracks of its own, so that these tests don't mind what hangs there. */
const lived = () => { const f = readContentDir('content'); f['works/paper-0-test.yaml'] = { id: 'test-paper', kind: 'paper', room: 'contemplation', featured: false, title: { zh: '试', en: 'Test' }, note: { zh: '一句。', en: 'A line.' }, abstract: { zh: '摘要。', en: 'Abstract.' } }; f['papers/test-paper.en.md'] = 'Text.'; f['tracks.yaml'] = ['one', 'two'].map((id) => ({ id, title: { zh: id, en: id }, file: `${id}.mp3` })); return validate(f).content!; };
const study = () => createGame(lived(), storage, (w: Work) => opened.push(w.id), 'zh');
test('读全文打开阅读面板，对话停在原处', () => {
  g = study(); g.arrive('contemplation'); g.open('work:test-paper'); finish(); const s = g.session.value, n = g.history.value.length;
  g.choose(1); expect(g.panel.value).toBe('paper'); expect(g.paper.value).toBe('test-paper'); expect(g.session.value).toEqual(s); expect(g.history.value).toHaveLength(n);
  g.panel.value = null; g.choose(0); expect(g.session.value?.node).toBe('abstract'); finish(); g.choose(0); expect(g.panel.value).toBe('paper');
});
test('“未回答”先说一句，再打开短文；第二次直接打开，总从列表开始', () => {
  g = study(); g.arrive('contemplation'); g.touch('contemplation:unanswered'); expect(g.session.value?.talk).toBe('contemplation:unanswered'); expect(g.panel.value).toBe('thoughts');
  finish(); g.choose(0); g.thought.value = 'rules'; g.panel.value = null;
  g.touch('contemplation:unanswered'); expect(g.session.value).toBeNull(); expect(g.panel.value).toBe('thoughts'); expect(g.thought.value).toBeNull();
});

const music = () => createGame(lived(), storage, () => {}, 'zh');
test('同一首在播放和暂停之间切换，换一首从头放', () => {
  g = music(); g.arrive('composition-room'); g.play('one'); expect(g.track.value).toEqual({ id: 'one', on: true });
  g.play('one'); expect(g.track.value).toEqual({ id: 'one', on: false }); g.play('one'); expect(g.track.value).toEqual({ id: 'one', on: true });
  g.play('two'); expect(g.track.value).toEqual({ id: 'two', on: true }); g.play('nobody'); expect(g.track.value?.id).toBe('two');
});
test('换房间、开地图、重新开始都停；关掉面板不停', () => {
  g = music(); for (const leave of [() => g.arrive('corridor'), () => g.openMap(), () => g.restart()]) {
    g.arrive('composition-room'); g.touch('composition-room:computer'); expect(g.panel.value).toBe('tracks'); g.play('one'); g.panel.value = null; expect(g.track.value?.on).toBe(true); leave(); expect(g.track.value).toBeNull();
  }
});
test('放不出来的记下来，再点一次会清掉重试；走开就忘了', () => {
  g = music(); g.arrive('composition-room'); g.play('one'); g.silence(false); expect(g.track.value).toBeNull(); expect(g.failed.value).toBe('one');
  g.play('one'); expect(g.failed.value).toBeNull(); expect(g.track.value?.on).toBe(true); g.silence(); expect(g.failed.value).toBeNull();
  g.play('one'); g.silence(false); g.arrive('corridor'); expect(g.failed.value).toBeNull();
});
test('电脑先说一句，再打开曲目；第二次直接打开', () => {
  g = music(); g.arrive('composition-room'); g.touch('composition-room:computer'); expect(g.session.value?.talk).toBe('composition-room:computer'); expect(g.panel.value).toBe('tracks');
  finish(); g.choose(0); g.panel.value = null; g.touch('composition-room:computer'); expect(g.session.value).toBeNull(); expect(g.panel.value).toBe('tracks');
});

const sail = (save?: object) => { if (save) storage.setItem('offshore.v1', JSON.stringify({ v: 1, started: true, seen: [], keys: [], ...save })); return createGame(ship(), storage, () => {}, 'zh'); };
test('最后一把房间钥匙到手，提示门能开了，排在瓶子前面；点开就是 B1 地图', () => {
  g = sail(); takeTheKey(); expect(g.notices.value).toEqual([{ kind: 'door', id: 'aft' }, { kind: 'bottle', id: 'second' }]);
  g.openNotice(); expect(g.screen.value).toBe('map'); expect(g.level.value).toBe('below'); expect(g.notices.value).toHaveLength(1);
  g.openMap(); expect(g.level.value).toBeNull();
});
test('钥匙齐全的旧存档，继续时只提示那扇门；进去过以后不再提示', () => {
  g = sail({ keys: ['shop-key'], visited: ['corridor'] }); g.resume(); expect(g.notices.value).toEqual([{ kind: 'door', id: 'aft' }]);
  g.enter('aft'); expect(g.notices.value).toEqual([]); g = sail(); g.resume(); expect(g.notices.value).toEqual([]);
});
test('拿到前舱的钥匙不另外提示：弹窗已经说了', () => {
  g = sail({ keys: ['shop-key'], bottles: ['second'], visited: ['aft'] }); g.enter('aft'); g.open('aft:last'); finish(); g.choose(0);
  expect(g.progress.value.keys).toContain('fore-key'); expect(g.panel.value).toBe('key'); expect(g.notices.value).toEqual([]);
});
test('进不去的地点，enter 不动', () => { g = sail({ keys: ['fore-key'] }); g.enter('corridor'); g.enter('aft'); expect(g.place.value).toBe('corridor'); g.enter('fore'); expect(g.place.value).toBe('fore'); });
test('去过的门再点一次直接进，没去过的先听它说', () => {
  g = sail({ keys: ['shop-key'] }); g.enter('corridor'); g.touch('corridor:aft'); expect(g.session.value?.talk).toBe('corridor:aft'); expect(g.place.value).toBe('corridor');
  finish(); g.choose(0); expect(g.place.value).toBe('aft'); g.arrive('corridor'); g.touch('corridor:aft'); expect(g.place.value).toBe('aft');
  g.arrive('corridor'); g.touch('corridor:fore'); expect(g.session.value?.talk).toBe('corridor:fore'); expect(g.place.value).toBe('corridor');
});
test('finish 只算一次', () => {
  g = sail(); g.finish(); expect(g.progress.value.ended).toBe(true); expect(g.notices.value).toEqual([{ kind: 'bottle', id: 'ninth' }]);
  g.finish(); expect(g.notices.value).toHaveLength(1); expect(g.progress.value.bottles.filter((b) => b === 'ninth')).toHaveLength(1);
});
test('翻开最后一页：对话停在原处，finish 之后来一只瓶子，合上面板才提示', () => {
  g = sail({ keys: ['fore-key'] }); g.enter('fore'); g.open('fore:log'); const s = g.session.value; g.choose(0);
  expect(g.panel.value).toBe('voyage'); expect(g.session.value).toEqual(s); g.finish(); expect(g.progress.value.bottles).toContain('ninth'); expect(g.panel.value).toBe('voyage');
  g.panel.value = null; expect(g.session.value).toEqual(s); expect(options(g.content, g.progress.value, g.session.value!).map((o) => o.choice.zh)).toEqual(['翻', '合上', '走']);
});
test('日志没翻到最后一页就走开，不算结局', () => {
  g = sail({ keys: ['fore-key'] }); g.enter('fore'); g.open('fore:log'); g.choose(2); expect(g.progress.value.ended).toBeFalsy(); expect(g.progress.value.bottles).not.toContain('ninth');
});

test('fresh：离开岸边以后点亮的才算；刷新、重新开始以后不算', () => {
  expect(g.fresh()).toEqual([]); g.arrive('shore'); g.enter('shop'); takeTheKey(); expect(g.fresh()).toEqual(['shop']);
  g.openMap(); g.arrive('cellar'); g.openMap(); g.arrive('shore'); expect(g.fresh()).toEqual(['shop']);                     // by way of somewhere else, and still not seen
  g.openMap(); g.arrive('shore'); expect(g.fresh()).toEqual([]);
  g = make(); expect(g.fresh()).toEqual([]); g.arrive('shore'); expect(g.fresh()).toEqual([]);                                // it was already lit when the page was opened
  g.restart(); g.enter('shop'); takeTheKey(); g.arrive('shore'); expect(g.fresh()).toEqual(['shop']);
});
