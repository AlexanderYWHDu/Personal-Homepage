# 离岸 第一期（骨架与唱片店）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 做出可以从头玩到“点亮唱片店”的双语网页：标题、开场、岸边、地图、对话、存档、道具栏和正式版唱片店。

**Architecture:** 内容是 YAML，由 Vite 插件在构建时校验并打包成虚拟模块。`state` 和 `dialogue` 是不碰画面的纯函数，`game` 用 signals 把它们接起来；Three.js 的 `stage` 和 Preact 的 `ui` 只读 `game`，互不引用。

**Tech Stack:** TypeScript（strict）、Vite 8、Three.js 0.188、Preact + @preact/signals、yaml、zod、Vitest、Playwright

**Spec:** `docs/superpowers/specs/2026-12-28-offshore-design.md`

## Global Constraints

- 原创作品：机器人、台词、界面、版式、技能的描述和声音全部原创；“内陆帝国”只用名字。不仿画封面、海报或他人角色。
- 每条文字都有 `zh` 和 `en`，英文按语气重写。
- 没有鉴定、战斗、失败、经验值；技能数值只展示，不影响任何选项。
- 结局前，任何台词都不解释岛在航行，也不点破“店主”是谁。
- 涉及真实经历的句子只用用户给的材料；没有材料就只写作品气质。
- 歌曲只放外链。字体和脚本全部自带，运行时不请求任何第三方域名。
- 每帧不超过 16 毫秒（用户现在的电脑）；近三年中端手机不低于 30 帧。
- 首屏资源（不含字体和封面）gzip 后不超过 500 KB，房间按需加载。
- 全程键盘可玩；文字对比度达到 WCAG AA；`prefers-reduced-motion` 时关闭摇晃和转向动画。
- 声音默认关闭。

## Review Focus

1. 浏览器禁用本地存储，或存档损坏：照常能玩，从头开始，不报错。（Task 2）
2. 连点：连续快速转向后朝向仍正确；重复拿钥匙只得到一把。（Task 2、Task 5）
3. 对话进行到一半切换语言：停在原句，历史和选项一起换语言。（Task 4、Task 7）
4. 标签页切到后台被限速：回来后不误判为卡顿而降低画质。（Task 5）
5. 手机横屏、WebGL 不可用或上下文丢失：仍能操作，恢复后不留黑屏。（Task 9）

## 文件结构

| 路径 | 职责 |
|---|---|
| `content/*.yaml`、`content/works/`、`content/talks/` | 全部文字和数据 |
| `public/covers/` | 用户提供的封面 |
| `src/content/` | `types.ts` 类型，`validate.ts` 校验，`plugin.ts` Vite 插件 |
| `src/state/` | `progress.ts` 进度规则，`save.ts` 读写存档 |
| `src/dialogue/engine.ts` | 推进对话 |
| `src/game.ts` | signals，把内容、进度、对话接起来 |
| `src/stage/` | `stage.ts` 渲染与点击，`camera.ts` 转向，`paint.ts` 滤镜，`quality.ts` 画质档位 |
| `src/rooms/` | `kit.ts` 共用零件，`chassis.ts` 三足底盘，`jazzy.ts`，`record-shop.ts`，`shore.ts`，`index.ts` 按需加载 |
| `src/ui/` | `App`、`Title`、`Intro`、`Log`、`Place`、`MapView`、`Items`、`Browse`、`Contact`、`Menu`、`styles.css` |
| `src/audio/tide.ts` | 合成潮声 |
| `tests/unit/`、`tests/e2e/` | 测试 |

`spike/record-store/` 是用户已认可的画面参考。移植它的参数和造型，不直接引用它的文件。

---

### Task 1: 项目骨架与内容校验

**Files:**
- Create: `package.json`、`tsconfig.json`、`vite.config.ts`、`index.html`、`.gitignore`、`src/content/types.ts`、`src/content/validate.ts`、`src/content/plugin.ts`、`src/virtual.d.ts`
- Test: `tests/unit/validate.test.ts`、`tests/unit/fixture.ts`

**Interfaces:**
- Produces（`types.ts`）：

```ts
export type Lang = 'zh' | 'en';
export type Text = Record<Lang, string>;
export type Stat = 'mind' | 'spirit' | 'body' | 'hands';
export interface Skill { id: string; stat: Stat; name: Text; cares: Text; value: number }
export interface Keeper { id: string; place: string; name: Text }
export interface Place { id: string; name: Text; open: boolean; slots: number; key?: string; map: { x: number; y: number } }
export interface Key { id: string; place: string; name: Text; memory: Text }
export interface Line extends Text { who: string }          // 'narr' | 'you' | keeper id | skill id
export interface Needs { anyWork?: string; stuck?: string; lacksKey?: string }
export interface Choice extends Text { go?: string; end?: true; links?: true; gives?: string; needs?: Needs }
export interface Node { lines: Line[]; choices: Choice[] }
export type Talk = Record<string, Node>;                     // 入口节点固定叫 'start'
export interface Work { id: string; kind: 'album'|'book'|'film'|'anime'|'project'; room: string; featured: boolean;
  title: Text; by: string; year?: number; image?: string; links: { name: string; url: string }[]; note: Text }
export interface Content { skills: Skill[]; keepers: Keeper[]; places: Place[]; keys: Key[]; works: Work[];
  talks: Record<string, Talk>; ui: Record<string, Text>; contact: { name: Text; url: string }[] }
```

- Produces：`validate(files: Record<string, unknown>): { content?: Content; errors: string[]; warnings: string[] }`，键是相对 `content/` 的路径；`virtual:content` 默认导出 `Content`。
- 对话编号：作品为 `work:<id>`，场景物品为 `<place>:<thing>`，机器人为 `<place>:keeper`。

- [ ] **Step 1: 建分支和工程**　分支名 `phase-1`。运行依赖：`three preact @preact/signals @fontsource-variable/noto-serif-sc @fontsource-variable/source-serif-4`。开发依赖：`typescript vite @preact/preset-vite @types/three yaml zod vitest @playwright/test`。脚本：`dev`、`build`（`tsc --noEmit && vite build`）、`test`（`vitest run`）、`e2e`（`playwright test`）。`.gitignore` 含 `node_modules`、`dist`、`test-results`。
- [ ] **Step 2: 写失败的测试**

`fixture.ts` 导出 `files()`，每次返回一套新的最小合法内容：地点 `shop`（`open`，`slots: 1`，`key: shop-key`）、`shore`（`open`，无钥匙）、`locked`（未开放）；机器人 `bot`；技能 `picky`；作品 `a`（`featured`，对话 3 行，选项依次为外链、结束）；对话 `shop:keeper`（2 行，选项 0 结束，选项 1 需要 `anyWork: shop` 并给 `shop-key`）、`shop:x`、`shop:y`、`shop:door`、`shop:lit`。

```ts
const errs = (edit: (f: any) => void) => { const f = files(); edit(f); return validate(f).errors.join('\n'); };

test('合法内容没有错误', () => expect(validate(files()).errors).toEqual([]));
test('缺英文时指出文件和字段', () =>
  expect(errs(f => { delete f['works/a.yaml'].title.en; })).toMatch(/works\/a\.yaml.*title\.en/));
test('跳转到不存在的节点', () =>
  expect(errs(f => { f['talks/shop.yaml'].keeper.start.choices[0] = { zh: '去', en: 'Go', go: 'nowhere' }; })).toMatch(/talks\/shop\.yaml.*nowhere/));
test('说话人不存在', () => expect(errs(f => { f['talks/shop.yaml'].keeper.start.lines[0].who = 'ghost'; })).toMatch(/ghost/));
test('房间不存在', () => expect(errs(f => { f['works/a.yaml'].room = 'attic'; })).toMatch(/works\/a\.yaml.*attic/));
test('钥匙不存在', () => expect(errs(f => { f['talks/shop.yaml'].keeper.start.choices[1].gives = 'no-key'; })).toMatch(/no-key/));
test('重点位超额', () => expect(errs(f => { f['works/b.yaml'] = { ...files()['works/a.yaml'], id: 'b' }; })).toMatch(/shop.*2.*1/));
test('作品编号重复', () => expect(errs(f => { f['works/b.yaml'] = { ...files()['works/a.yaml'], featured: false }; })).toMatch(/重复.*a/));
test('没有封面只警告', () => {
  const f = files(); delete f['works/a.yaml'].image; const r = validate(f);
  expect(r.errors).toEqual([]); expect(r.warnings.join()).toMatch(/a.*封面/);
});
```

- [ ] **Step 3: 运行，确认失败**　`npx vitest run tests/unit/validate.test.ts`，预期：找不到 `validate`。
- [ ] **Step 4: 实现 `validate`**　用 zod 检查形状，再做引用检查。错误格式：`<文件>: <字段路径> <原因>`。每个 `choice` 恰好有 `go`、`end`、`links` 之一；`gives` 可与 `end` 或 `go` 同用。作品文件的 `talk` 字段拆到 `talks['work:<id>']`。
- [ ] **Step 5: 实现 `contentPlugin(): Plugin`**　读取 `content/**/*.yaml`，有错误时用 `this.error` 中止并列出全部错误。写了 `image` 但 `public/covers/` 里没有文件时，警告并删去该字段。开发时改动 YAML 触发整页刷新。
- [ ] **Step 6: 运行，确认通过**　`npm test`
- [ ] **Step 7: 提交**　`feat: project skeleton with validated content`（含 `docs/`）

---

### Task 2: 进度与存档

**Files:**
- Create: `src/state/progress.ts`、`src/state/save.ts`
- Test: `tests/unit/progress.test.ts`、`tests/unit/save.test.ts`

**Interfaces:**
- Consumes: `Content`、`Needs`（Task 1）
- Produces：

```ts
export interface Progress { v: 1; started: boolean; seen: string[]; keys: string[]; lang: Lang | null; sound: boolean; paint: boolean }
export const fresh: () => Progress;                          // sound: false, paint: true, lang: null
export const markSeen: (p: Progress, talkId: string) => Progress;
export const takeKey: (p: Progress, keyId: string) => Progress;
export const isLit: (c: Content, p: Progress, placeId: string) => boolean;
export const isStuck: (c: Content, p: Progress, placeId: string) => boolean;
export const meets: (c: Content, p: Progress, needs?: Needs) => boolean;
// save.ts
export const loadProgress: (c: Content, storage: Storage | null) => Progress;
export const saveProgress: (p: Progress, storage: Storage | null) => void;
export const clearProgress: (p: Progress, storage: Storage | null) => Progress;   // 保留 lang、sound、paint
```

- [ ] **Step 1: 写失败的测试**（`mem(text)` 是测试内的 `Storage`，任意键都返回 `text`）

```ts
const see = (...ids: string[]) => ids.reduce(markSeen, fresh());
test('同一把钥匙只拿一次', () => expect(takeKey(takeKey(fresh(), 'shop-key'), 'shop-key').keys).toEqual(['shop-key']));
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
test('anyWork 只认这间房的作品', () => {
  expect(meets(c, see('shop:x'), { anyWork: 'shop' })).toBe(false);
  expect(meets(c, see('work:a'), { anyWork: 'shop' })).toBe(true);
});
test('损坏的存档从头开始', () => expect(loadProgress(c, mem('{oops'))).toEqual(fresh()));
test('存储不可用时不抛错', () => {
  const bad = { getItem() { throw new Error(); }, setItem() { throw new Error(); } } as unknown as Storage;
  expect(loadProgress(c, bad)).toEqual(fresh()); expect(() => saveProgress(fresh(), bad)).not.toThrow();
});
test('忽略不认识的条目', () => {
  const p = loadProgress(c, mem(JSON.stringify({ ...fresh(), seen: ['work:a', 'work:gone'], keys: ['gone'] })));
  expect(p.seen).toEqual(['work:a']); expect(p.keys).toEqual([]);
});
test('重新开始保留语言和设置', () =>
  expect(clearProgress({ ...fresh(), started: true, lang: 'en', sound: true }, null)).toEqual({ ...fresh(), lang: 'en', sound: true }));
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/progress.test.ts tests/unit/save.test.ts`
- [ ] **Step 3: 实现**　存储键为 `offshore.v1`。所有函数返回新对象，不改入参。
- [ ] **Step 4: 运行，确认通过**
- [ ] **Step 5: 提交**　`feat: progress rules and saves`

---

### Task 3: 第一期的全部文案

**Files:**
- Create: `content/{skills,keepers,places,keys,ui,contact}.yaml`、`content/works/{koibito-e,ants-from-up-there,the-unattended}.yaml`、`content/talks/{shore,record-shop}.yaml`、`public/covers/README.txt`
- Test: `tests/unit/content.test.ts`

**Interfaces:**
- Produces 编号：地点 `shore`、`record-shop`、`bookshop`、`screening-room`、`workshop`；机器人 `jazzy`；钥匙 `record-shop-key`；对话 `shore:{intro,sea,rocks,lamps}`、`record-shop:{keeper,turntable,window,chair,greenlamp,redlamp,clock,door,bins,lit}`。
- 技能编号，按设计文档 6.2 的顺序：`logic grain occam picky teardown unsaid`、`inland trial nostalgia insomnia whatif solitude`、`balance appetite snooze pulse walk throat`、`itchy detour heckler later tidy shutter`。

- [ ] **Step 1: 写失败的测试**（`readContentDir`、`longestPath`、`speakers` 是测试内的小工具）

```ts
test('真实内容通过校验', () => expect(validate(readContentDir('content')).errors).toEqual([]));
test('24 个技能，每项六个', () => {
  for (const s of ['mind', 'spirit', 'body', 'hands']) expect(c.skills.filter(k => k.stat === s)).toHaveLength(6);
});
test('开场任何走法都不超过 12 行', () => expect(longestPath(c.talks['shore:intro'])).toBeLessThanOrEqual(12));
test('本期至少八个技能开口', () => {
  const ids = c.skills.map(s => s.id); expect(speakers(c).filter(w => ids.includes(w)).length).toBeGreaterThanOrEqual(8);
});
test('平衡感数值最低', () => expect(Math.min(...c.skills.map(s => s.value))).toBe(c.skills.find(s => s.id === 'balance')!.value));
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 写数据**
  - 技能名和 `cares` 照设计文档 6.2。占位数值：`picky` 7、`nostalgia` 8、`balance` 3，其余 5；文件顶部注明“占位，发布前由用户确认”。
  - `record-shop` 与 `shore` 为 `open: true`，其余 `false`。四间房的 `slots` 依次为 3、4、5、3。
  - 作者和年份：Lamp，2004；Black Country, New Road，2022；《The Unattended》的 `by` 写 `……`，不写年份和链接。前两张的链接用小样里的 Spotify 搜索地址。
- [ ] **Step 4: 移植已认可的对话**　把 `spike/record-store/content.js` 的 `nodes` 逐句搬过来，说话人改为 `bot→jazzy`、`linger→nostalgia`、`legs→balance`。小样的 `start` 作为进店时的 `record-shop:keeper` 的 `start` 节点，小样的 `keeper` 节点改名 `again`，由 `start` 的一个选项进入。删去 `door` 里“小样到此为止”那句。
- [ ] **Step 5: 写新文案**（原文照录）

`shore:intro`

| 节点 | who | zh | en |
|---|---|---|---|
| start | snooze | 再躺一会儿。醒着的时候，你又没有做得更好。 | Stay down a bit. You weren't doing any better awake. |
| | balance | 背后是石头。你躺的地方不是床。 | That's rock under your back. This isn't a bed. |
| | snooze | 别听它的。听海。 | Ignore it. Listen to the sea. |
| | 选项 → wake | 睁开眼睛。 | Open your eyes. |
| | 选项 → listen | 再听一会儿。 | Listen a little longer. |
| listen | inland | 海只是外面。里面更大，你很久没去了。 | The sea's only the outside. The inside is bigger. You haven't been in a while. |
| | balance | 它在动。……我是说海。 | It's moving. …The sea, I mean. |
| | snooze | 好吧。五分钟也算睡过了。 | Fine. Five minutes counts as sleep. |
| | 选项 → wake | 睁开眼睛。 | Open your eyes. |
| wake | narr | 傍晚。远处有四盏灯，都没亮。 | Evening. Four lamps in the distance, none of them lit. |
| | narr | 你摸了摸口袋，空的。可你的手还在找什么。 | You check your pockets. Empty. Your hand goes on looking. |
| | logic | 没有人会去找自己从没有过的东西。 | Nobody searches for a thing they never had. |
| | 选项 end | 站起来。 | Get up. |

`record-shop:keeper` 新增内容。前两个选项同时加在 `start` 和 `again` 上。

| 节点 | who | zh | en |
|---|---|---|---|
| 选项 → rattle | needs: anyWork、lacksKey | “你一晃就响。” | "You rattle when you move." |
| 选项 → hint | needs: stuck | “你有没有见过一把钥匙？” | "Have you seen a key anywhere?" |
| hint | jazzy | 钥匙？没有哦。这里只有唱片、灰尘和我。 | A key? Nope. There's only records, dust and me. |
| | jazzy | 不过我最近转身的时候，节奏感特别强！ | My rhythm's been really strong lately when I turn round, though! |
| | 选项 → rattle | “转一下，我听听。” | "Turn round. Let me hear." |
| rattle | jazzy | 听见没有！这是我的节奏感，天生的！ | Hear that? That's my sense of rhythm. I was born with it! |
| | pulse | 不在拍子上。每次都晚半拍。 | It's off the beat. Half a beat late, every time. |
| | occam | 鼓里有东西。 | There's something in the drum. |
| | 选项 → open | “我能看看里面吗？” | "Can I look inside?" |
| | 选项 end | “是挺有节奏的。” | "Very rhythmic." |
| open | narr | 爵士并拢三条腿，郑重地弯下来，让你拧松鼓边的螺丝。 | Jazzy draws its three legs together and bows, very solemnly, so you can loosen the lugs. |
| | narr | 一把铜钥匙滑进你手里，匙柄是一张小唱片。 | A brass key slides into your hand. Its bow is a tiny record. |
| | jazzy | 那……我以后就不响了？ | So… I won't rattle any more? |
| | narr | 它晃了晃，很安静。又晃了晃，这次自己哼了一声“叮”。 | It wiggles. Silence. It wiggles again, and this time hums the clink itself. |
| | nostalgia | 你的手比你先认出这把钥匙。 | Your hand knew this key before you did. |
| | 选项 gives、end | 收好钥匙。 | Keep the key. |

其他

| 对话 | who | zh | en |
|---|---|---|---|
| record-shop:lit | narr | 唱片店的灯稳稳地亮了。 | The record shop's lamp steadies, and stays on. |
| | inland | 一盏了。你把这里忘得很整齐，像收拾过行李。 | That's one. You forgot this place so neatly, as if you'd packed. |
| turntable 追加 | teardown | 四颗防锈螺丝。装它的人怕的不是灰。 | Four rustproof screws. Whoever fitted this wasn't worried about dust. |
| record-shop:bins | narr | 箱子里全是空纸套，标签还没写。 | Nothing in the bins but blank sleeves, labels still unwritten. |
| shore:sea | narr | 没有船，也没有别的岸。 | No ship. No other shore. |
| | balance | 水在往后退。 | The water's going backwards. |
| | occam | 是潮水。 | It's the tide. |
| shore:rocks | narr | 石头很平，边缘齐得像裁过。 | The rock is flat, its edge as neat as if it had been cut. |
| | teardown | 石头不会自己长成直线。 | Rock doesn't grow in straight lines. |
| shore:lamps | narr | 四盏灯，四扇门。总得有人去开。 | Four lamps, four doors. Somebody has to open them. |
| | snooze | 明天也行。 | Tomorrow would do. |

`lit` 的选项为「继续。」/ "Go on."，其余为「先看看别的。」/ "I'll look around."，都是 `end`。

- [ ] **Step 6: 运行，确认通过**　`npm test`
- [ ] **Step 7: 提交**　`feat: phase one copy in both languages`

---

### Task 4: 对话引擎与 game

**Files:**
- Create: `src/dialogue/engine.ts`、`src/game.ts`
- Test: `tests/unit/engine.test.ts`、`tests/unit/game.test.ts`

**Interfaces:**
- Consumes: Task 1 类型，Task 2 全部函数
- Produces：

```ts
// engine.ts：只存引用，不存文字，所以切换语言不丢位置
export interface Session { talk: string; node: string; shown: number }
export type Entry = { run: number; talk: string; node: string } & ({ line: number } | { choice: number });
export const begin: (talk: string) => Session;                                  // 已显示第 1 行
export const advance: (c: Content, s: Session) => Session;                      // 到末行后不变
export const atEnd: (c: Content, s: Session) => boolean;
export const options: (c: Content, p: Progress, s: Session) => { index: number; choice: Choice }[];  // 过滤 needs
export const entryText: (c: Content, e: Entry) => { who: string; text: Text };

// game.ts
export type Screen = 'title' | 'intro' | 'place' | 'map';
export interface Game {
  content: Content; screen: Signal<Screen>; place: Signal<string>; view: Signal<number>; lang: Signal<Lang>;
  progress: Signal<Progress>; session: Signal<Session | null>; history: Signal<Entry[]>;
  panel: Signal<'items' | 'contact' | 'browse' | null>; justLit: Signal<string | null>;
  start(): void; resume(): void; restart(): void; enter(place: string): void; openMap(): void;
  open(talk: string): void; next(): void; choose(index: number): void; skipIntro(): void;
  setLang(l: Lang): void; toggle(k: 'sound' | 'paint'): void }
export const createGame: (c: Content, storage: Storage | null, openLinks: (w: Work) => void, browserLang: string) => Game;
```

- [ ] **Step 1: 写失败的测试**（`finish(g)` 连续 `next()` 到末行；`atLast(talk)` 返回停在末行的 `Session`）

```ts
test('逐行推进，末行后不动', () => {
  let s = begin('shop:keeper'); for (let i = 0; i < 9; i++) s = advance(c, s); expect(s.shown).toBe(2);
});
test('不满足 needs 的选项不出现，编号保持原位', () => {
  expect(options(c, fresh(), atLast('shop:keeper')).map(o => o.index)).toEqual([0]);
  expect(options(c, markSeen(fresh(), 'work:a'), atLast('shop:keeper')).map(o => o.index)).toEqual([0, 1]);
});
test('对话中途切换语言，停在原句', () => {
  g.open('work:a'); g.next(); const before = { s: g.session.value, h: g.history.value };
  g.setLang('en'); expect({ s: g.session.value, h: g.history.value }).toEqual(before);
});
test('读完一段才算看过', () => {
  g.open('work:a'); expect(g.progress.value.seen).toEqual([]); finish(g); expect(g.progress.value.seen).toEqual(['work:a']);
});
test('没读到末行时 choose 无效', () => { g.open('shop:keeper'); const s = g.session.value; g.choose(0); expect(g.session.value).toEqual(s); });
test('外链选项打开链接，但不结束对话', () => {
  g.open('work:a'); finish(g); const s = g.session.value; g.choose(0); expect(opened).toEqual(['a']); expect(g.session.value).toEqual(s);
});
test('拿到钥匙后播放点亮独白', () => {
  g.enter('shop'); g.open('work:a'); finish(g); g.open('shop:keeper'); finish(g); g.choose(1);
  expect(g.progress.value.keys).toEqual(['shop-key']); expect(g.justLit.value).toBe('shop'); expect(g.session.value?.talk).toBe('shop:lit');
});
test('没开放的地点进不去', () => { g.enter('locked'); expect(g.place.value).not.toBe('locked'); });
test('历史最多 200 条', () => { for (let i = 0; i < 300; i++) g.open('shop:x'); expect(g.history.value.length).toBeLessThanOrEqual(200); });
test('语言跟随浏览器，非中文一律英文', () => { expect(make('zh-TW').lang.value).toBe('zh'); expect(make('fr').lang.value).toBe('en'); });
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/engine.test.ts tests/unit/game.test.ts`
- [ ] **Step 3: 实现**　`progress` 变化时用 `effect` 存档。`start()` 清空剧情并进入 `intro`；`resume()` 直接到地图；开场结束或跳过后 `started = true`，进入 `shore`。首次进入唱片店自动打开 `record-shop:keeper`。`choose` 遇到 `gives` 时先 `takeKey`，再打开 `<place>:lit`。
- [ ] **Step 4: 运行，确认通过**
- [ ] **Step 5: 提交**　`feat: dialogue engine and game store`

---

### Task 5: 舞台、油画滤镜与画质档位

**Files:**
- Create: `src/stage/camera.ts`、`src/stage/quality.ts`、`src/stage/paint.ts`、`src/stage/stage.ts`、`src/rooms/types.ts`
- Test: `tests/unit/camera.test.ts`、`tests/unit/quality.test.ts`

**Interfaces:**
- Produces：

```ts
// rooms/types.ts
export interface View { name: string; yaw: number; eye: [number, number, number] }   // name 是 ui.yaml 的键
export interface Room { scene: THREE.Scene; views: View[]; hotspots: THREE.Object3D[];   // userData: { talk: string; view: number }
  update(t: number, o: { calm: boolean; talking: boolean }): void; dispose(): void }
// camera.ts
export interface Rig { view: number; turn(dir: -1 | 1, now: number): void; at(now: number): { yaw: number; eye: [number, number, number] } }
export const createRig: (views: View[], duration: number) => Rig;
// quality.ts
export interface Quality { scale: number; samples: 4 | 3; relief: boolean }
export const LEVELS: Quality[];
export const createGovernor: (targetMs: number, onDrop: (level: number) => void) => { frame(ms: number, visible: boolean): void; level: number };
// paint.ts
export const createPaint: (r: THREE.WebGLRenderer) => { setSize(w: number, h: number): void; set(q: Quality, on: boolean): void;
  render(scene: THREE.Scene, cam: THREE.Camera): void; dispose(): void };
// stage.ts
export interface Stage { setRoom(r: Room): void; turn(dir: -1 | 1): void; setPaint(on: boolean): void; setTalking(on: boolean): void;
  onPick(cb: (talk: string | null) => void): void; onHover(cb: (h: { talk: string; x: number; y: number } | null) => void): void; dispose(): void }
export const createStage: (canvas: HTMLCanvasElement, o: { calm: boolean; mobile: boolean }) => Stage | null;   // 没有 WebGL2 时为 null
```

- [ ] **Step 1: 写失败的测试**（`norm` 把角度归到 0～2π；`feed(g, ms, n, visible = true)` 连喂 n 帧）

```ts
test('快速连转五次，停在正确朝向', () => {
  const r = createRig(four, 1000); for (let i = 0; i < 5; i++) r.turn(1, i * 50);
  expect(r.view).toBe(1); expect(norm(r.at(5000).yaw)).toBeCloseTo(norm(four[1].yaw));
});
test('转向走近路', () => { const r = createRig(four, 1000); r.turn(-1, 0); expect(Math.abs(r.at(1000).yaw - four[0].yaw)).toBeCloseTo(Math.PI / 2); });
test('时长为 0 时立即到位', () => { const r = createRig(four, 0); r.turn(1, 0); expect(norm(r.at(0).yaw)).toBeCloseTo(norm(four[1].yaw)); });
test('单朝向场景不能转', () => { const r = createRig([four[0]], 1000); r.turn(1, 0); expect(r.view).toBe(0); });
test('持续掉帧才降一档', () => { const g = gov(18); feed(g, 25, 89); expect(g.level).toBe(0); feed(g, 25, 1); expect(g.level).toBe(1); });
test('后台限速不降档', () => { const g = gov(18); feed(g, 500, 200); feed(g, 25, 200, false); expect(g.level).toBe(0); });
test('最低档不再下降', () => { const g = gov(18); feed(g, 60, 2000); expect(g.level).toBe(LEVELS.length - 1); });
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现 `camera.ts`、`quality.ts`**　档位依次为 `{1, 4, true}`、`{0.8, 4, true}`、`{0.8, 3, true}`、`{0.65, 3, false}`。90 帧平均值超过目标时降一档；单帧大于 250 毫秒或页面不可见时忽略并清空累计。目标：桌面 18，手机 33。
- [ ] **Step 4: 移植 `paint.ts`**　着色步骤和全部常数照 `spike/record-store/paint.js`；采样半宽改为 `#define`；`relief: false` 时跳过起伏步骤。
- [ ] **Step 5: 实现 `stage.ts`**　渲染尺寸、镜头呼吸和转向缓动照小样 `main.js`。尺寸为 0 时不渲染也不改缓冲。监听 `webglcontextlost`（`preventDefault`）和 `webglcontextrestored`（重建滤镜并重设尺寸）。`setRoom` 时释放上一间房。点击命中当前朝向的热点时回调其 `talk`，否则回调 `null`。
- [ ] **Step 6: 运行**　`npm test && npm run build`，预期：测试 PASS，类型检查通过。
- [ ] **Step 7: 提交**　`feat: stage, oil filter and quality levels`

---

### Task 6: 唱片店与爵士

**Files:**
- Create: `src/rooms/{kit,chassis,jazzy,record-shop,index}.ts`
- Test: `tests/unit/record-shop.test.ts`

**Interfaces:**
- Consumes: `Room`、`View`（Task 5），`Work`（Task 1）
- Produces：
  - `makeKit(scene: THREE.Scene, seed: number)`，返回 `{ mat, box, cyl, rod, ball, hotspot(talk, view, position, yaw), strokes, planks, sideLamps(xWest, xEast), pendant(position), dispose }`
  - `buildChassis(kit, parent): { body: THREE.Group; beat(t: number, calm: boolean): void }`，三条腿不动，`body` 随拍子起伏
  - `buildJazzy(kit, parent): { update(t, o): void }`
  - `buildRecordShop(works: Work[]): Room`
  - `loadRoom(place: string, works: Work[]): Promise<Room>`，用动态 `import()`

- [ ] **Step 1: 写失败的测试**（用桩替换 `document.createElement('canvas')`，场景图在 Node 里建）

```ts
test('四个朝向', () => expect(room.views.map(v => v.name)).toEqual(['north', 'east', 'south', 'west']));
test('每个热点都有对应的对话', () => { for (const h of room.hotspots) expect(content.talks).toHaveProperty([h.userData.talk]); });
test('每个朝向至少两个热点', () => {
  for (let v = 0; v < 4; v++) expect(room.hotspots.filter(h => h.userData.view === v).length).toBeGreaterThanOrEqual(2);
});
test('只有重点唱片上西墙', () => {
  const r = buildRecordShop([...featured, { ...featured[0], id: 'extra', featured: false }]);
  expect(r.hotspots.filter(h => h.userData.talk.startsWith('work:')).map(h => h.userData.view)).toEqual([3, 3, 3]);
});
test('dispose 释放全部几何体和材质', () => { const left = trackDisposals(room); room.dispose(); expect(left()).toEqual([]); });
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现**　造型、尺寸、颜色和灯光照 `spike/record-store/scene.js`。机位：北 `[0, 1.6, 2.0]`，东 `[-1.15, 1.6, 0]`，南 `[0, 1.6, -1.15]`，西 `[-0.6, 1.6, 0]`。三个唱片箱合成一个热点 `record-shop:bins`。封面路径为 `import.meta.env.BASE_URL + 'covers/' + image`；没有 `image` 时用写着标题的占位纸套。
- [ ] **Step 4: 运行，确认通过**　`npm test`
- [ ] **Step 5: 提交**　`feat: record shop and Jazzy`

---

### Task 7: 对话栏与房间界面

**Files:**
- Create: `src/main.tsx`、`src/ui/{App,Place,Log,Browse}.tsx`、`src/ui/styles.css`、`playwright.config.ts`
- Test: `tests/e2e/shop.spec.ts`

**Interfaces:**
- Consumes: `Game`（Task 4）、`createStage`（Task 5）、`loadRoom`（Task 6）
- Produces: `App({ game })` 按 `game.screen` 切换；`Place({ game })`；`Log({ game })`。支持 `?place=record-shop&lang=zh`，跳过标题直接进房间，此时不自动打开对话。
- `data-testid`：`stage`、`log`、`choices`、`near`、`turn-left`、`turn-right`、`lang`。

- [ ] **Step 1: 写失败的测试**（`openAlbumToEnd` 就是第二条测试的前三行）

```ts
test('首次打开就撑满窗口', async ({ page }) => {
  await page.goto('/?place=record-shop'); const h = page.viewportSize()!.height;
  for (const id of ['log', 'stage']) expect(await page.getByTestId(id).boundingBox()).toMatchObject({ y: 0, height: h });
});
test('只用键盘也能听完一张专辑', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh'); await page.keyboard.press('ArrowLeft');
  await page.getByTestId('near').getByRole('button', { name: '《恋人へ》' }).press('Enter');
  for (let i = 0; i < 4; i++) await page.keyboard.press('Space');
  await expect(page.getByTestId('choices').getByRole('button')).toHaveCount(3);
  await page.keyboard.press('3'); await expect(page.getByTestId('choices').getByRole('button')).toHaveCount(0);
});
test('中途切换语言，历史和选项一起换', async ({ page }) => {
  await openAlbumToEnd(page); await page.getByTestId('lang').click();
  await expect(page.getByTestId('log')).toContainText('The corners have worn round.');
  await expect(page.getByTestId('choices')).toContainText('Put it on');
});
test('不请求第三方域名', async ({ page }) => {
  const out: string[] = []; page.on('request', r => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) out.push(r.url()); });
  await page.goto('/?place=record-shop'); await page.waitForLoadState('networkidle'); expect(out).toEqual([]);
});
```

- [ ] **Step 2: 运行，确认失败**　`npx playwright install chromium`，再 `npm run e2e`
- [ ] **Step 3: 实现**　布局、颜色和字体照小样 `style.css`（`body` 钉在四边，手机为上下两栏）。`Log` 标注技能的属性和数值；新内容出现时滚到底，用户正在往上翻时不抢滚动。选中热点后焦点移到对话栏；焦点在按钮上时，空格和回车只触发该按钮。点门回到地图。`Browse` 列出本房间 `featured: false` 的作品；一件都没有时改为打开 `<place>:bins`。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run e2e`
- [ ] **Step 5: 提交**　`feat: dialogue log and room screen`

---

### Task 8: 标题、开场与岸边

**Files:**
- Create: `src/ui/Title.tsx`、`src/ui/Intro.tsx`、`src/rooms/shore.ts`
- Modify: `src/ui/App.tsx`、`src/rooms/index.ts`、`src/rooms/kit.ts`
- Test: `tests/e2e/opening.spec.ts`

**Interfaces:**
- Consumes: `Game.start/resume/restart/skipIntro`
- Produces: `buildShore(lit: string[]): Room`，一个朝向（`name: 'shore'`），热点 `shore:sea`、`shore:rocks`、`shore:lamps`

- [ ] **Step 1: 写失败的测试**（`btn(page, name)` 即 `page.getByRole('button', { name })`；语言固定为中文）

```ts
test('新访客只有“醒来”', async ({ page }) => {
  await page.goto('/?lang=zh'); await expect(btn(page, '醒来')).toBeVisible(); await expect(btn(page, '继续')).toHaveCount(0);
});
test('走完开场到达岸边', async ({ page }) => {
  await page.goto('/?lang=zh'); await btn(page, '醒来').click();
  for (const pick of ['再听一会儿。', '睁开眼睛。', '站起来。']) { await readToEnd(page); await btn(page, pick).click(); }
  for (const n of ['海', '礁石', '远处的灯']) await expect(page.getByTestId('near').getByRole('button', { name: n })).toBeVisible();
});
test('跳过开场也到岸边', async ({ page }) => {
  await page.goto('/?lang=zh'); await btn(page, '醒来').click(); await btn(page, '跳过').click();
  await expect(page.getByTestId('near').getByRole('button', { name: '海' })).toBeVisible();
});
test('刷新后“继续”回到地图', async ({ page }) => {
  await skipToShore(page); await page.goto('/?lang=zh'); await btn(page, '继续').click(); await expect(page.getByTestId('map')).toBeVisible();
});
test('重新开始要确认，取消则保留进度', async ({ page }) => {
  await skipToShore(page); await page.goto('/?lang=zh'); await btn(page, '重新开始').click(); await btn(page, '取消').click();
  await expect(btn(page, '继续')).toBeVisible();
});
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现**
  - 标题：深海青底，一条缓慢起伏的地平线，“离岸 / OFFSHORE”，按钮和语言切换。`map` 屏先放带 `data-testid="map"` 的空容器，Task 9 填充。
  - 开场：全黑，只有居中的对话和“跳过”。选“睁开眼睛”后用 1.5 秒从黑淡入岸边；减少动态效果时直接切换。
  - 岸边：平整的礁石、傍晚的海、远处四盏灯，已点亮房间的灯为暖黄色。海面着色器从唱片店移到 `kit.ts` 共用。
- [ ] **Step 4: 运行，确认通过**
- [ ] **Step 5: 提交**　`feat: title, opening and shore`

---

### Task 9: 地图、道具栏、声音与兜底

**Files:**
- Create: `src/ui/{MapView,Items,Contact,Menu}.tsx`、`src/audio/tide.ts`
- Modify: `src/ui/App.tsx`、`src/ui/Place.tsx`
- Test: `tests/e2e/map.spec.ts`

**Interfaces:**
- Consumes: `isLit`（Task 2）、`Game`
- Produces: `createTide(): { set(on: boolean): void }`，首次打开时才创建 `AudioContext`

- [ ] **Step 1: 写失败的测试**（`takeKey(page)` 全程走界面：听《恋人へ》→ 爵士 →“你一晃就响。”→“我能看看里面吗？”→“收好钥匙。”）

```ts
test('没开放的房间进不去', async ({ page }) => {
  await openMap(page); await expect(page.getByRole('button', { name: /书店.*门还锁着/ })).toBeDisabled();
});
test('拿到钥匙后灯亮，道具栏出现钥匙', async ({ page }) => {
  await takeKey(page); await openMap(page); await expect(page.getByRole('button', { name: /唱片店.*已点亮/ })).toBeVisible();
  await btn(page, '道具栏').click(); await expect(page.getByTestId('key-slot')).toHaveCount(4);
  await expect(page.getByRole('button', { name: '唱片店的钥匙' })).toBeVisible();
});
test('Esc 关闭面板并归还焦点', async ({ page }) => {
  await openMap(page); await btn(page, '道具栏').click(); await page.keyboard.press('Escape'); await expect(btn(page, '道具栏')).toBeFocused();
});
test('不支持 WebGL 时显示联系方式面板', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/?lang=zh'); await expect(page.getByTestId('contact')).toBeVisible();
});
test('上下文丢失后恢复', async ({ page }) => {
  await page.goto('/?place=record-shop'); await loseAndRestoreContext(page);   // WEBGL_lose_context
  expect(await centreBrightness(page)).toBeGreaterThan(8);                      // 从 page.screenshot 取中心 20×20 平均亮度
});
test('横屏手机能走到选项', async ({ page }) => {
  await page.setViewportSize({ width: 812, height: 375 }); await openAlbumToEnd(page);
  await expect(page.getByTestId('choices').getByRole('button').last()).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(812);
});
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现**
  - 地图：代码绘制的 SVG 岛屿，等深线用噪声抖动。岛形狭长，北端略尖，南端平齐，这是线索，界面上不作说明。左岸红，右岸绿。节点是叠在图上的真按钮，位置取自 `places.yaml`，点击区不小于 44×44。
  - 道具栏：四个钥匙格，点开显示名字和记忆。本期没有现实物品，不显示该分区。
  - 菜单：地图、道具栏、联系方式、语言、声音、油画。人物页和漂流瓶本期不放入口。
  - `contact.yaml` 为空时写“联系方式还没有写上”/ "No contact details yet"。
  - 潮声参数照小样 `main.js` 的 `toggleSound`。
- [ ] **Step 4: 运行，确认通过**
- [ ] **Step 5: 提交**　`feat: map, items, tide and fallbacks`

---

### Task 10: 全流程、性能与收尾

**Files:**
- Create: `tests/e2e/playthrough.spec.ts`、`tests/e2e/a11y.spec.ts`、`scripts/check-size.mjs`、`README.md`
- Delete: `spike/`（用户看过正式版并同意之后）

- [ ] **Step 1: 写全流程测试**　中英文各一次：标题 → 开场 → 岸边 → 地图 → 唱片店 → 三张专辑 → 拿钥匙 → 地图灯亮 → 刷新 → 继续，断言灯仍亮、控制台没有错误。
- [ ] **Step 2: 写无障碍测试**　安装 `@axe-core/playwright`，对标题、唱片店、地图、道具栏各跑一次，断言 `wcag2a` 和 `wcag2aa` 的 `violations` 为空。
- [ ] **Step 3: 写体积检查**　`check-size.mjs` 统计 `dist/index.html` 直接加载的脚本和样式（排除字体），gzip 后超过 500 KB 时退出码为 1。运行：`npm run build`，再 `node scripts/check-size.mjs`。
- [ ] **Step 4: 测性能**　前台窗口打开 `npm run preview`，在唱片店四个朝向各录 10 秒，平均帧时间不超过 16 毫秒。再用真实手机通过局域网打开，不低于 30 帧。把设备和数字写进 README；没有测到的如实写“未测”。
- [ ] **Step 5: 写 README**　怎么运行、怎么加一张专辑、封面放哪里、怎么改文案。
- [ ] **Step 6: 全部运行**　`npm test`、`npm run build`、`npm run e2e`，预期：全部 PASS。
- [ ] **Step 7: 请用户试玩**　确认画面和文案后，删除 `spike/`，并把 `.claude/launch.json` 的启动项换成正式版。
- [ ] **Step 8: 提交**　`feat: finish phase one`

## 本期不做

书店、放映室、工作室、动力室与结局、人物页、漂流瓶、现实物品、简览版、部署上线。它们各有自己的计划，沿用本期的接口。
