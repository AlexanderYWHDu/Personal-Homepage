# 离岸 第四期（地下一层）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 每间房的地板上多一块能掀开的暗格，下面是游戏厅、沉思阁、动漫房、编曲间，由一条走廊连着；走廊两头各有一扇还打不开的门。

**Architecture:** 先把“一个地点有几面展示墙、在哪一层、正上方是谁”写进内容格式，存档加“去过哪里”。上下楼走 `game.touch()`，和岸边点房子是同一条路。走廊是一间普通的房间。四间地下房沿用地上房间的做法，每间一个任务，做完一间就能从上面走下去一间。

**Tech Stack:** 与前三期相同（TypeScript strict、Vite 8、Three.js 0.188、Preact + signals、yaml、zod、Vitest、Playwright），不加依赖。

**Spec:** `docs/superpowers/specs/2026-12-28-offshore-design.md`（版本 2）

## Global Constraints

- 原创作品：机器人、台词、界面、版式全部原创。不仿画游戏、动漫的画面和角色；唯一例外是用户自己的神户小鸟布娃娃，按照片建模。
- 每条文字都有 `zh` 和 `en`，英文按语气重写。漂流瓶和沉思阁的短文可以只有一种语言。
- 没有鉴定、战斗、失败、经验值。
- 动力室之前只给暗示：任何文字都不解释岛在航行、店主是谁、瓶子会被烧。走廊前后两扇门只叫“锁着的门” / “A locked door”，给读屏的名称补方位；内容和代码里能被访客看到的地方不出现真名。
- 机器人只叫主角“你”，叫店主“店主”。作品种类为项目、论文时不写作者。
- 用户的经历只写设计文档 6.4 和 5.2 列出的事实；其余只写心情和问题。编曲间只写“很久没弹”，不写原因。沉思阁只列问题，不替用户写答案或立场。
- 论文的全文和曲子的音频照用户给的原样放，不改字，不重新编码。空着的画框如实空着。不编年份、来历和写作的原因。
- 编曲间的英文名是 Composition room。
- 字体和脚本全部自带，运行时不请求任何第三方域名；外链只在点击后打开。音频只在点了播放之后才下载。
- 每帧不超过 16 毫秒（用户现在的电脑）；首屏资源 gzip 后不超过 500 KB；房间按需加载。
- 全程键盘可玩；对比度达到 WCAG AA；`prefers-reduced-motion` 时画面静止。
- 每间房：四个朝向、重点墙、展柜、机器人、门、至少 3 件普通物品、至少 2 处线索；编曲间没有重点墙和展柜，由电脑代替；西墙红灯，东墙绿灯。地下的房间没有窗。

## Review Focus

1. 带第三期的旧存档回来（四把钥匙齐、看过全部动漫）：不报错，已看过的动漫仍算看过，道具栏先只有四格，下去一次后变八格。（Task 1、Task 2）
2. 用户以后加第 4 篇论文、第 7 首曲子，或拿掉几件：空画框和曲目列表跟着变，不用改代码，台词仍说得通，测试也不红。（Task 6、Task 7）
3. 曲子正在放时转去地图、下楼、重新开始，或音频文件坏了、网络慢：声音停下，界面不留着“正在放”，坏了的那首说得清楚。（Task 7）
4. 手机竖屏打开 B1 地图：七个地点互不重叠，都点得到；还没去过走廊时，点不了的地方说得清为什么。（Task 2）
5. 只用键盘从唱片店下到游戏厅、走进走廊、再从书店上来：每一步焦点都落在看得见的东西上。（Task 8）

## 文件结构

| 路径 | 职责 |
|---|---|
| `src/content/{types,validate,plugin}.ts` | 墙、楼层、两种新作品、论文全文、短文、曲目 |
| `src/state/{progress,save}.ts` | 去过哪里、能去哪里、新条件 |
| `src/game.ts` | 上下楼、当前展柜、正在放的曲子 |
| `src/ui/MapView.tsx` → 加 `src/ui/chart.ts`（新） | 地图面板；两层的海岸线和路线从面板里移出来 |
| `src/ui/{Letter,Thoughts,Paper,Tracks,NowPlaying}.tsx`（新） | 瓶子、短文、论文共用的阅读版式；短文列表；论文全文；电脑里的曲目；播放条 |
| `src/audio/player.ts`（新） | 放一首、暂停、拖动、停 |
| `src/rooms/shell.ts` | 加 `buildHatch`、`buildLadder` |
| `src/rooms/{corridor,arcade,anime-room,contemplation,composition-room}.ts`（新） | 五个场景 |
| `src/rooms/{coin,cel,whether,rest}.ts`（新） | 四个机器人 |
| `src/rooms/{kotori,midi,headphones}.ts`（新） | 三件物品的模型，房间和道具栏共用 |
| `src/rooms/computer.ts`（新） | 编曲间的电脑 |
| `content/talks/{corridor,arcade,anime-room,contemplation,composition-room}.yaml`、`content/works/{game,paper}-*.yaml`、`content/papers/*.md`、`content/thoughts/*.yaml`、`content/tracks.yaml`（新） | 文案 |

地点编号和名字：

| 编号 | 名字 | 正上方 | 钥匙 | 地图位置 x, y |
|---|---|---|---|---|
| `arcade` | 游戏厅 / Arcade | `record-shop` | `arcade-key` | 34, 38 |
| `contemplation` | 沉思阁 / Contemplation room | `bookshop` | `contemplation-key` | 66, 38 |
| `anime-room` | 动漫房 / Anime room | `screening-room` | `anime-room-key` | 34, 63 |
| `composition-room` | 编曲间 / Composition room | `workshop` | `composition-room-key` | 66, 63 |
| `corridor` | 走廊 / Corridor | 无 | 无 | 50, 50 |
| `fore`、`aft` | 锁着的门 / A locked door（`open: false`） | 无 | 无 | 50, 19；50, 82 |

---

### Task 1: 内容格式和存档

**Files:**
- Modify: `src/content/{types,validate,plugin}.ts`、`src/state/{progress,save}.ts`、`src/ui/{cards,names}.ts`、`src/ui/Collection.tsx`、`src/game.ts`、`content/places.yaml`
- Create: `public/songs/README.txt`
- Test: `tests/unit/{fixture,validate,progress,save,cards,game}.test.ts`、`tests/unit/rooms.test.ts`、`tests/e2e/shelf.tsx`

**Interfaces:**
- Produces:

```ts
export interface Wall { id: string; slots: number; /** 墙下展柜的对话 */ browse: string }
export interface Place { id: string; name: Text; open: boolean; level: 'ground' | 'below'; /** 地下的房间：正上方是谁 */ over?: string;
  walls: Wall[]; key?: string; map: { x: number; y: number } }                         // 取代 slots 和 browse；level 不写就是 ground
export interface Work { /* 原有 */ kind: …| 'game' | 'paper'; wall?: string; abstract?: Text; /** content/papers/<id>.{zh,en}.md */ text?: Partial<Text> }
export interface Track { id: string; title: Text; file: string; /** 'm:ss' */ length?: string }
export interface Needs { /* 原有 */ allKeys?: true; been?: string }
export interface Choice { /* 原有 */ enter?: string; read?: true }                      // 与 go/end/links/map/turn/bottles 八选一；read 打开论文全文
export interface Content { /* 原有 */ thoughts: Bottle[]; tracks: Track[] }             // content/thoughts/*.yaml，没有 needs；content/tracks.yaml
export interface Progress { /* 原有 */ visited: string[] }
// progress.ts
export const goneBelow: (c: Content, p: Progress) => boolean;                           // 到过任意一个地下的地点
export const canGo: (c: Content, p: Progress, placeId: string) => boolean;              // 地图上点得了吗：地上看 open；地下还要到过它或走廊
export const allKeys: (c: Content, p: Progress) => boolean;                             // 开着的、有钥匙的房间都点亮；一间都没有时为 false
// cards.ts
export function cards(c: Content, cabinet: string, lang: Lang): Card[];                 // cabinet 是 `<地点>:<browse>`
// game.ts
export interface Game { /* 原有 */ cabinet: Signal<string | null> }
```

校验规则：

| 情况 | 结果 |
|---|---|
| 地点有多面墙，作品没写 `wall` | 报错“这间房有几面墙，要写 wall” |
| 只有一面墙 | `wall` 自动填上那一面的编号 |
| 某面墙的重点作品多过 `slots` | 报错，指明地点和墙 |
| 没开放的地点，`browse` 的对话还没写 | 允许；开放以后必须有 |
| `over` 指向不存在或地下的地点 | 报错 |
| `enter` 指向不存在或没开放的地点 | 报错 |
| 开放的、有机器人的地点没写 `key` | 报错（岸边和走廊没有机器人，不要求） |
| `project`、`paper` 没有 `by` | 允许；其他种类报错 |
| `paper` 没写 `talk` | 自动生成（见下） |
| `content/papers/` 里的文件对不上任何论文 | 报错，指明文件 |
| 作品写了 `read` 选项却没有全文 | 报错 |
| 曲子的音频文件找不到 | 只提醒，并去掉这首 |
| 短文标 `draft` | 只提醒 |

自动生成的对话，让用户加论文时不用写台词：`start` 的旁白是 `note`；选项依次是“看摘要。” / “Read the abstract.”（`go: abstract`，有摘要才有）、“读全文。” / “Read the whole thing.”（`read`，有全文才有）、“去看原文。” / “Read the original.”（`links`，有链接才有）、“放回墙上。” / “Leave it on the wall.”（`end`）。有摘要时另有 `abstract` 一段，旁白是摘要全文；自己写了 `talk` 时这一段也会加上，可以用 `go: abstract` 指过去。

- [ ] **Step 1: 写失败的测试**　`fixture.ts` 的 `shop` 改为 `walls: [{ id: 'west', slots: 1, browse: 'x' }]`，`locked` 改为 `walls: [{ id: 'west', slots: 2, browse: 'y' }]`；加地下的 `cellar`（`open: true`、`level: 'below'`、`over: 'shop'`、`walls: []`）；`talks/shop.yaml` 加 `hatch`（选项 `enter: 'cellar'` 和“走”），`talks/cellar.yaml` 加 `ladder`（`enter: 'shop'` 和“走”）。

```ts
// validate.test.ts
test('一面墙不用写 wall，两面墙一定要写', () => {
  expect(content().works[0]!.wall).toBe('west');
  const two = (f: any) => { f['places.yaml'][1].walls.push({ id: 'east', slots: 1, browse: 'y' }); };
  expect(errs(two)).toMatch(/works\/a\.yaml.*wall/); expect(errs((f) => { two(f); f['works/a.yaml'].wall = 'east'; })).toBe('');
  expect(errs((f) => { f['works/a.yaml'].wall = 'north'; })).toMatch(/works\/a\.yaml.*没有叫 north 的墙/);
});
test('重点位按墙数', () => expect(errs((f) => { f['works/b.yaml'] = { ...files()['works/a.yaml'], id: 'b' }; })).toMatch(/shop.*west.*2.*1/));
test('上下楼的去处要存在、要开放', () => {
  expect(errs((f) => { f['places.yaml'].at(-1).over = 'attic'; })).toMatch(/places\.yaml.*attic/);
  expect(errs((f) => { f['talks/shop.yaml'].hatch.start.choices[0].enter = 'locked'; })).toMatch(/talks\/shop\.yaml.*locked/);
});
test('论文不写对话也能用', () => {
  const f = files(), bare = (o: object) => { const { talk, image, ...rest } = files()['works/a.yaml']; return { ...rest, featured: false, ...o }; };
  f['works/p.yaml'] = bare({ id: 'p', kind: 'paper', abstract: { zh: '摘要全文', en: 'The abstract' } });
  f['papers/p.en.md'] = 'Whole text';
  const r = validate(f); expect(r.errors).toEqual([]);
  expect(r.content!.talks['work:p']!.abstract!.lines[0]!.zh).toBe('摘要全文');
  expect(r.content!.talks['work:p']!.start!.choices.map((o) => o.go ?? (o.read ? 'read' : o.links ? 'links' : 'end'))).toEqual(['abstract', 'read', 'links', 'end']);
  expect(r.content!.works.find((w) => w.id === 'p')!.text).toEqual({ en: 'Whole text' });
  delete f['works/p.yaml']; expect(validate(f).errors.join()).toMatch(/papers\/p\.en\.md/);
});
test('短文按文件名排，不能写条件', () => {
  const f = files(); f['thoughts/1.yaml'] = { id: 'why', title: { zh: '问', en: 'Q' }, body: { zh: '？' } };
  expect(validate(f).content!.thoughts.map((b) => b.id)).toEqual(['why']);
  f['thoughts/1.yaml'].needs = { hasKey: 'shop-key' }; expect(validate(f).errors.join()).toMatch(/thoughts\/1\.yaml.*needs/);
});
// progress.test.ts，been = (…ids) => ({ ...fresh(), visited: ids })
test('没下去过不知道有地下；到过一间只能点那一间，到过走廊都能点', () => {
  expect(goneBelow(c, been('shop'))).toBe(false); expect(goneBelow(c, been('cellar'))).toBe(true);
  /* 加一个地下的 'den' 和 'corridor'：been('cellar') 时 canGo(den) 为 false，been('corridor') 时为 true；canGo(locked) 始终 false */
});
test('集齐只算开着的房间', () => { expect(allKeys(c, fresh())).toBe(false); expect(allKeys(c, takeKey(fresh(), 'shop-key'))).toBe(true); });
// validate.test.ts：tracks.yaml 编号不重复、length 是 m:ss；整个文件不存在时 tracks 为 []
// save.test.ts：旧存档没有 visited 读成 []；不存在的地点被去掉
// cards.test.ts：cards(c, 'shop:x', 'zh') 只取这面墙的作品
// game.test.ts：touch('shop:x') 后 g.cabinet.value === 'shop:x'
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/validate.test.ts tests/unit/progress.test.ts tests/unit/save.test.ts tests/unit/cards.test.ts tests/unit/game.test.ts`
- [ ] **Step 3: 实现**　`places.yaml` 现有四间房各写一面 `west` 墙，数值不变；岸边 `walls: []`。`Collection` 的标题取 `game.cabinet` 的界面名。书名号规则改为：`project`、`paper` 不加。`plugin.ts` 读 `content/papers/*.md`，检查 `public/songs/`，并监听两处。`public/songs/README.txt` 写明 mp3 或 m4a、文件名对应 `tracks.yaml` 的 `file`。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run build && npx playwright test collection`
- [ ] **Step 5: 提交**　`feat: walls, levels, and room for games, papers and tracks`

---

### Task 2: 上下楼、两层地图、八格钥匙

**Files:**
- Create: `src/ui/chart.ts`、`tests/unit/chart.test.ts`
- Modify: `src/game.ts`、`src/main.tsx`、`src/ui/{MapView,Items}.tsx`、`src/ui/styles.css`、`content/ui.yaml`
- Test: `tests/unit/game.test.ts`、`tests/e2e/map.spec.ts`

**Interfaces:**
- Consumes: `goneBelow`、`canGo`、`allKeys`、`Choice.enter`
- Produces:

```ts
export interface Game { /* 原有 */ arrive(place: string): void }                        // 进门但不打招呼；`?place=` 用它
// chart.ts
export const COAST: { land: string; south: string; port: string; starboard: string; depths: string[] };   // 从 MapView 移来，数值不变
export const pathTo: (from: Point, to: Point) => string;                                // 岸边到房子的小路
export const DECK: { corridor: string; doors: string[] };                                // B1：走廊的长方形，六条短线通向六个地点
```

`touch(talk)` 在现有判断里加两条，放在“正在说的那段话”之前：

| 点到的 | 结果 |
|---|---|
| `<这里>:hatch`，并且这段话听过 | `enter(正下方的房间)` |
| `<这里>:ladder`，这里写了 `over`，并且这段话听过 | `enter(正上方的房间)` |

第一次点先说话，从选项里下去；以后直接走。书店原有的 `bookshop:ladder` 是书梯，没有 `over`，不受影响。选项带 `enter` 时调用 `game.enter`。

`enter`、`arrive` 都把地点记进 `visited`，并把 `started` 设为真。第一次进某个地点：有 `<地点>:keeper` 就先开口；没有时，有 `<地点>:arrive` 就说那一段。`NOT_THINGS` 加 `hatch`、`ladder`、`arrive`。

**地图**：到过地下才出现两个按钮“地上” / “Ground”、“B1” / “B1”（`aria-pressed`），打开时停在访客所在的那层。B1 的轮廓沿用岛的海岸，画成虚线，不画水深；中间是走廊。状态文字：没去过写“没去过” / “Not been there”，去过没点亮写“灯没亮”，走廊去过后不写状态。`fore`、`aft` 不写状态，无障碍名是“锁着的门，北面” / “A locked door, north side”和“锁着的门，南面” / “A locked door, south side”（界面键 `map.fore`、`map.aft`）。`canGo` 为假的节点不能点；走廊没去过时，B1 图下方有一句提示：“走进走廊以后，别的门就都认得了。” / “Once you’ve been in the corridor, you’ll know the other doors.”

**道具栏**：只给有钥匙的地点留格子；没到过地下时只有地上的四格。“有些格子是空的”那句只看已经显示的格子。

- [ ] **Step 1: 写失败的测试**

```ts
// game.test.ts
test('第一次掀开先听，选了才下去；以后点了就下去', () => {
  g.enter('shop'); g.choose(0); g.touch('shop:hatch'); expect(g.place.value).toBe('shop'); expect(g.session.value?.talk).toBe('shop:hatch');
  g.choose(0); expect(g.place.value).toBe('cellar'); expect(g.progress.value.visited).toContain('cellar');
  g.touch('cellar:ladder'); g.choose(0); expect(g.place.value).toBe('shop'); g.touch('shop:hatch'); expect(g.place.value).toBe('cellar');
});
test('别的房间里叫 ladder 的东西只是说话', () => { /* shop 没有 over，加 talks shop:ladder：touch 两次都是 open，地点不变 */ });
test('从网址直接进来也算去过、算开始过，但不打招呼', () => { g.arrive('shop'); expect(g.progress.value).toMatchObject({ started: true, visited: ['shop'] }); expect(g.session.value).toBeNull(); });
// chart.test.ts
test('地上的海岸线没有变', () => { /* COAST.land 的前 40 个字符等于移动前从页面取到的值 */ });
// map.spec.ts
test('没下去过，地图只有一层，道具栏四格', async ({ page }) => { /* 旧存档四把钥匙：没有“B1”按钮，key-slot 4 个 */ });
test('下去过：地图停在 B1，没去过的点不了，去过走廊就都能点', async ({ page }) => { /* preload visited: ['arcade'] 与 ['arcade','corridor'] 两种；断言按钮 disabled、文字、提示句；key-slot 8 个 */ });
test('手机上 B1 的七个地点不重叠，都在图里', async ({ page }) => { /* 375×667 与 390×844、两种语言：七个节点的包围盒两两不相交，且都在 .chart 内 */ });
```

  浏览器测试用到的地下地点，在这个任务里先以 `open: false` 写进 `places.yaml`（`walls` 写 Task 4～7 里的值，先不写 `key`）；需要房间开放或八格钥匙的断言标 `test.fixme`，Task 8 去掉。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/game.test.ts tests/unit/chart.test.ts`；`npx playwright test map`
- [ ] **Step 3: 实现**　先移动 `chart.ts`，确认地上那层的图没有变化，再加 B1。
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test map a11y opening`
- [ ] **Step 5: 看图**　截 1280×720、390×844 两层地图，对照用户的草图：中间一条走廊，左右各两间，前后各一间。
- [ ] **Step 6: 提交**　`feat: a way down, and a map with two floors`

---

### Task 3: 暗格、梯子和走廊

**Files:**
- Create: `src/rooms/corridor.ts`、`content/talks/corridor.yaml`、`tests/unit/corridor.test.ts`
- Modify: `src/rooms/{shell,types,index}.ts`、`src/ui/Place.tsx`、`content/{places,ui}.yaml`

**Interfaces:**
- Produces:

```ts
export function buildHatch(kit: Kit, parent: THREE.Object3D, plank: THREE.Material): void;     // 0.95 见方的活板，铜边、两只合页、一只凹进去的拉环，边缝里漏出一线光；userData.part = 'hatch'
export function buildLadder(kit: Kit, parent: THREE.Object3D, h: number): void;                 // 直梯，通到天花板上的方口
export interface Outside { /* 原有 */ holes: boolean[] }                                        // 每间开着的、有钥匙的房间一个；true = 钥匙在手里
export function buildCorridor(now: Outside): Room;
```

**走廊**：铁灰。X 1.5、Z 4.2、H 2.6，没有窗。地上一条磨旧的绿毯，墙两边都有扶手，天花板上走着管子，靠后的管子更粗、裹着石棉布。

| 朝向 | 眼睛 | 摆什么 |
|---|---|---|
| 北 | 0, 1.6, 1.6 | `corridor:fore`：厚铁门，六只门闩，中间一只大手轮，门底下的缝里没有光；`corridor:clock`：门旁的钟，八个数字，和唱片店那只一模一样 |
| 东 | −1.32, 1.6, 0 | `place:contemplation`（左）、`place:composition-room`（右），门心在 z ∓1.15；两扇门之间上方是绿灯 `corridor:greenlamp` |
| 南 | 0, 1.6, −1.6 | `corridor:aft`：门上两排锁孔，数量等于 `holes.length`，拿到的那把会插在孔里，露出铜匙柄；门底下的缝里透出橙色的光；`corridor:pipes`：手靠近是热的 |
| 西 | 1.32, 1.6, 0 | `place:arcade`（右）、`place:anime-room`（左）；中间上方是红灯 `corridor:redlamp` |

四扇房门上各有一盏小灯，房间点亮后随之亮起（`sync`，只用自发光）。没开放的房间，门照画，不作热点。门板颜色取各房间的主色。

**`corridor.yaml`**：

| 对话 | 名字 | 要点 |
|---|---|---|
| `arrive` | 不显示 | 两句：旁白说走廊比上面几间房加起来还长一点；平衡感说地板在很轻地抖，“像有人在远处一直踩着缝纫机” |
| `fore` | 锁着的门 / A locked door | 推不动。门是从外面锁的。逻辑思维：“从外面锁，说明里面没有人。”如果当初：“或者说明，出来的人不打算回去。” |
| `aft` | 锁着的门 / A locked door | 八个锁孔，像一张还没填完的表；门是暖的。集齐以后换一段（`needs: { allKeys: true }`）：八把都插上了，转得动，门却没开；里面有个很闷的声音说：“还没到换班的时候。” |
| `pipes` | 管子 / Pipes | 越往后越烫。空气里有一点纸烧过的味道。胃口说这不是饭的味道 |
| `clock` | 钟 / Clock | 只有八个数字，指着和楼上不一样的时间 |
| `greenlamp`、`redlamp` | 绿灯、红灯 | 每段写新句子 |

- [ ] **Step 1: 写失败的测试**

```ts
// corridor.test.ts，now(n) = { lit: [], bottles: [], holes: Array.from({ length: 8 }, (_, i) => i < n) }
test('前后各一扇锁着的门，左右各两扇房门，方位和地图一致', () => {
  expect(at(0)).toContain('corridor:fore'); expect(at(2)).toContain('corridor:aft');
  /* 五个地点都开放时：朝西 arcade 的 z < anime-room 的 z；朝东 contemplation 的 z < composition-room 的 z */
});
test('锁孔跟着钥匙填上', () => { /* buildCorridor(now(3))：可见的匙柄 3 个、孔 8 个；sync(now(8)) 后 8 个 */ });
test('房间点亮，门上的灯跟着亮', () => { /* sync({ lit: ['arcade'], … }) 后只有 arcade 那盏 emissiveIntensity > 0.5 */ });
test('四扇房门在手机和电脑上都完整入镜', () => { /* 视角 1、3，(0.95, 68°)、(1.1, 58°)、(1.6, 58°)：门的包围盒投影后 |x| < 0.98 */ });
test('没有对应对话的热点一个也没有；减弱动态时画面不动；dispose 全部释放', () => { /* 写法照 rooms.test.ts */ });
```

  `content.test.ts` 的“不说破”一条把 `c.places`、`c.thoughts` 也加进去。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/corridor.test.ts tests/unit/content.test.ts`
- [ ] **Step 3: 实现**　`corridor` 改为 `open: true`。`buildHatch`、`buildLadder` 在 Task 4 才有人用，这里先在走廊测试里各建一次，查材质释放。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run build`
- [ ] **Step 5: 看图**　`?place=corridor` 截四个朝向，1280×720 和 390×844；`node scripts/measure.mjs corridor` 每帧 ≤16 ms。
- [ ] **Step 6: 提交**　`feat: a corridor under the island`

---

### Task 4: 游戏厅

**Files:**
- Create: `src/rooms/{arcade,coin}.ts`、`content/talks/arcade.yaml`、`content/works/game-{1-seabed,2-rewrite,3-symphonic-rain,4-disco-elysium,5-arknights,6-muse-dash}.yaml`、`content/bottles/11-again.yaml`、`tests/e2e/arcade.spec.ts`
- Modify: `src/rooms/{record-shop,key,index}.ts`、`content/talks/record-shop.yaml`、`content/{places,keys,keepers,ui}.yaml`、`public/covers/README.txt`
- Test: `tests/unit/{content,rooms,key,model}.test.ts`

**Interfaces:**
- Consumes: `buildHatch`、`buildLadder`、`Wall`
- Produces: `buildArcade(works, now): Room`；`buildCoin(kit, parent)`；墙 `novels`（西，3，`novel-case`）、`games`（东，3，`game-case`）；`rooms.test.ts` 的 `WALLS: Record<地点, Record<墙, 朝向>>`，以后几间照填

**六件藏品**，主视觉竖版 2:3。只写下表的事实和气质，不剧透，不引用原作台词：

| 编号 | 标题 | 作者、年份 | 可以说的 | 链接 |
|---|---|---|---|---|
| `seabed` | SeaBed / SeaBed | Paleontology，2016 | 三个人轮流讲，讲的是一个不见了的恋人；很长，很安静 | `https://store.steampowered.com/app/583090/` |
| `rewrite` | Rewrite / Rewrite | Key，2011 | 城市叫风祭，绿得过分；名字的意思是重写。小鸟在里面，娃娃在隔壁 | `https://store.steampowered.com/app/1680000/` |
| `symphonic-rain` | 交响乐之雨 / Symphonic Rain | 工画堂工作室 / Kogado Studio，2004 | 一座雨不停的城，学音乐的人在里面弹琴；歌是冈崎律子写的 | `https://store.steampowered.com/app/629650/` |
| `disco-elysium` | 极乐迪斯科 / Disco Elysium | ZA/UM，2019 | 一个人醒来，脑子里很多声音。内陆帝国和逻辑思维同时觉得眼熟，谁也不承认 | `https://store.steampowered.com/app/632470/` |
| `arknights` | 明日方舟 / Arknights | 鹰角网络 / Hypergryph，2019 | 塔防；整理喜欢把每个人放在该放的格子上 | `https://www.arknights.global/` |
| `muse-dash` | Muse Dash / Muse Dash | PeroPeroGames，2018 | 天上一路、地上一路，跟着拍子打；节拍不肯停 | `https://store.steampowered.com/app/774171/` |

**`arcade.yaml`**：

| 对话 | 名字 | 要点 |
|---|---|---|
| `keeper` | 投币 / Coin | 什么事都问“再来一局？”。输了也高兴，因为可以再来。`start`、`back`、`look`、`whose`（店主从不投币，只说“最后一局”）、`walls`（为什么分两面墙：一面是读的，一面是打的，它觉得都是玩）、`stuck`、`hint`、`press`、`after` |
| `cushions` | 地上的坐垫 / Floor cushions | 两只，只有一只坐扁了。独处 |
| `scores` | 排行榜 / High scores | 十个名字全是 AAA。审判怀疑是同一个人 |
| `cables` | 线 / Cables | 每根都扎好、贴了标签，扎带扣在地板的环上。整理很满意，拆解问为什么要扣住 |
| `novel-case`、`game-case` | 盒子柜 / Box case；卡带柜 / Cartridge case | 展柜，各两句 |
| `ladder`、`greenlamp`、`redlamp`、`door`、`lit` | 梯子等 | `door` 的选项是 `enter: corridor` 和“再待一会儿” |

**拿钥匙**：看过任意一件藏品后，投币多出“你总在晃，是不是有东西卡着？” → `stuck`（它说从没收过一枚币，却一直觉得硌得慌）→ “按一下退币。” → `press`（咔哒一声，掉出来的不是硬币）→ “收好钥匙。” 卡住时 `hint` 也通到 `press`。线索另有两处：地板在颤，线都扣在地上。

**钥匙**：匙柄是十字方向键，匙齿是两颗圆按钮。记忆：“匙柄是一只方向键，左边那一侧磨得最亮。有人总想往回走。” / “The bow is a direction pad, worn brightest on the left. Somebody kept wanting to go back.”

**唱片店**：`record-shop:hatch`，“地板上的暗格” / “Hatch in the floor”，朝向 0，位置取柜台前、爵士右边的空地（约 0.4, 0, −1.1；再靠近镜头，下边就出画了）。对话两句：旁白说有一块地板的木纹对不上，边上露着一线紫光；打岔说下面有人在喊“再来一局”。选项“掀开，下去。” / “Lift it and climb down.”、“先不下去。” / “Not yet.”。爵士第一次打招呼加一句：“脚下那块板会响，别怕，下面是游戏厅！” / “That board under you creaks. Don’t worry, it’s only the arcade!”

**画面**：紫墙、近黑的地毯上有荧光蓝的折线。X 3.6、Z 3.4、H 2.7。北：两台原创街机（屏幕上是抽象的方块和波纹）、坐垫、电视和线；投币站在左边。东、西：各三张主视觉，画框边是一条灯带，下面各一只柜子。南：门、梯子、排行榜。**投币**：三足底盘上一台半人高的小街机，屏幕是脸（两只像素眼睛），两只手是带圆球的摇杆，胸口是投币口和退币口；说话时屏幕上跳出 “?” 和 “!”。

**瓶子** `11-again`（`hasKey: arcade-key`，草稿）：再来一局 / One more round。问“最后一局”到底是哪一局，不写事件。

- [ ] **Step 1: 写失败的测试**　`rooms.test.ts` 的检查改为按 `WALLS` 逐面墙做；加两条，并给四间地上房各跑一遍：

```ts
test('暗格一进门就看得见，不被挡住', () => {
  /* 朝向 0；包围盒八角在 (1.6, 58°)、(0.95, 68°) 投影后 |x| < 0.98、y > −0.98；取板面 9 点，hidden < 0.2 */ });   // 没做下面那间的房间先跳过：以 content.places 里有没有 over 指向它且 open 为准
test('地下的房间有梯子和通走廊的门，没有窗', () => { /* `${id}:ladder`、`${id}:door` 在朝向 2；对话 `${id}:door` 有 enter: corridor；没有 `${id}:window` */ });
// content.test.ts：文案的 describe.each 加 arcade；“重点位刚好放满”改为每面墙 1 ≤ 数量 ≤ slots；瓶子数改为 c.bottles.length，仍要求全部等得到
test('游戏都有作者、年份和外链', () => { for (const w of c.works.filter((o) => o.kind === 'game')) { expect(w.by && w.year, w.id).toBeTruthy(); expect(w.links).toHaveLength(1); } });
// arcade.spec.ts
test('从唱片店掀开暗格下去，投币先开口；再点梯子上来', async ({ page }) => { /* 首次有选项，第二次点暗格直接到 */ });
test('两面墙各有自己的展柜', async ({ page }) => { /* 西墙点“盒子柜”、东墙点“卡带柜”，面板标题各自正确 */ });
test('按退币，拿到钥匙', async ({ page }) => { /* 照 workshop.spec 的写法 */ });
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/content.test.ts tests/unit/rooms.test.ts tests/unit/key.test.ts`
- [ ] **Step 3: 写文案和钥匙，提交**　写完从头念一遍：删掉解释玩笑的句子、和别的房间重复的句式、替用户编的经历。`feat: what the arcade has to say`
- [ ] **Step 4: 做画面，打开房间**
- [ ] **Step 5: 运行，确认通过**　`npm test && npx playwright test arcade shop a11y collection`
- [ ] **Step 6: 看图**　四个朝向和唱片店北面，1280×720、390×844；`node scripts/measure.mjs arcade` ≤16 ms。
- [ ] **Step 7: 提交**　`feat: open the arcade`

---

### Task 5: 动漫房

**Files:**
- Create: `src/rooms/{anime-room,cel,kotori}.ts`、`content/talks/anime-room.yaml`、`content/bottles/12-kotori.yaml`、`tests/e2e/anime-room.spec.ts`
- Rename: `content/works/film-{1-tatami-galaxy,2-patlabor-2,3-sonny-boy}.yaml` → `anime-…`；`film-4`、`film-5` → `film-1-terrorizers`、`film-2-yi-yi`
- Modify: `src/rooms/{screening-room,model,key,index}.ts`、`content/talks/screening-room.yaml`、`content/{items,keys,keepers,places,ui}.yaml`
- Test: `tests/unit/{content,rooms,key,model}.test.ts`、`tests/e2e/{screening-room,playthrough}.spec.ts`

**Interfaces:**
- Produces: `buildAnimeRoom(works, now)`；`buildCel(kit, parent)`；`buildKotori(kit, parent): { update(t, calm): void }`，坐姿，高 1，屁股在 y = 0，脸朝 +z；物品 `kotori`；墙 `west`（3，`tapes-chest`）

**搬家**：三部动漫 `room: anime-room`，编号不变，所以旧存档里看过的仍算看过。三篇对话里 `twenty-four` 的四句改由 `cel` 说，按它的口气重写。

**放映室**：海报按实际数量居中（`GAP * ((n - 1) / 2 - i) + SHIFT`），`slots` 仍是 5。二十四的 `five` 改名 `these`，问句改为“墙上为什么挂这些？” / “Why these, on the wall?”；台词不说数量，用户补电影以后仍然成立。它第一次打招呼加一句提到脚下那块板。暗格 `screening-room:hatch` 放在座椅左边（约 −1.3, 0, −1.1），边缝漏橙光；座椅整体右移约 0.4，给它让出地方。

**`anime-room.yaml`**：

| 对话 | 名字 | 要点 |
|---|---|---|
| `keeper` | 赛璐璐 / Cel | 说话像下集预告：“下回，访客转向西墙，等待着他的究竟是——海报。”`start`、`back`、`look`、`whose`（店主总说看完这集就睡）、`wall`、`seat`、`hint`、`after` |
| `kotori` | 神户小鸟布娃娃 / Kotori plush | 看过即想起来。旁白写样子：绿眼睛、两条麻花辫、头上两朵花。平衡感：“她坐得有点歪。”选项“把她扶正。” → `under`：垫子下面压着一把钥匙 → “收好钥匙。” 拿走以后换一段：坐得端端正正，像什么也没发生过 |
| `lightbox` | 灯箱桌 / Light table | 一叠透明片，每张只差一点点。逻辑思维、快门 |
| `sofa` | 矮沙发 / Low sofa | 一侧陷下去。赖床赞成 |
| `tv` | 旧电视 / Old television | 没有信号，雪花往一个方向飘 |
| `tapes-chest` | 录像带柜 / Tape chest | 展柜 |
| `ladder`、`greenlamp`、`redlamp`、`door`、`lit` | | 每段写新句子 |

不看娃娃也能拿到：卡住时问赛璐璐 → `hint`（“下回预告：有人一直没有坐正”）→ 仍要去点娃娃，`hint` 把娃娃的名字说出来。

**娃娃**（对照用户给的照片，照片不进仓库）：头占一半高；棕色长发，刘海分三撮盖住额头，两侧垂到胸前，后面披着；两条粗麻花辫从耳上垂到腰，扎着棕绳；头顶一根向后弯的翘毛；左右各一朵粉瓣黄心的花。绿眼睛黑边，白色高光，小小的粉色嘴。白裙，裙摆和袖口一圈红边，下面露出蕾丝；红色领结，结上一只金色小王冠；棕色短靴朝前伸。

**物品** `kotori`：神户小鸟布娃娃 / Kotori plush。记忆：“头很大，所以总要靠着什么才坐得住。绿眼睛一直看着门那边。” / “Her head’s so big she always needs something to lean on. The green eyes keep watching the door.”
**钥匙**：匙柄是一台圆角小电视，两根天线。记忆：“匙柄是一台小电视，屏幕是空的。总觉得下一集就在里面。” / “The bow is a little television with an empty screen. It feels as if the next episode is in there.”
**画面**：暖橙墙，浅木地板，矮家具。北：电视、沙发，娃娃坐在沙发旁的垫子上，赛璐璐在右；东：灯箱桌、绿灯；西：三张海报和柜子；南：门、梯子。**赛璐璐**：身体是立着的灯箱，正面插着一张透明片，上面画着脸，每换一句就抽掉一张换一张；手是两只夹子。
**瓶子** `12-kotori`（`hasItem: kotori`，草稿）：她坐在那里 / She just sits there。问为什么一样东西什么也不做，也算陪着。

- [ ] **Step 1: 写失败的测试**

```ts
// content.test.ts：describe.each 加 anime-room
test('动漫都在动漫房，放映室只剩电影，编号没变', () => {
  expect(c.works.filter((w) => w.kind === 'anime').map((w) => [w.id, w.room])).toEqual([['tatami-galaxy', 'anime-room'], ['patlabor-2', 'anime-room'], ['sonny-boy', 'anime-room']]);
  expect(c.works.filter((w) => w.room === 'screening-room').map((w) => w.id)).toEqual(['terrorizers', 'yi-yi']);
});
test('在哪间房说话的，就是哪间房的机器人', () => { /* 每件作品、每段房间对话里出现的机器人，place 都等于那间房 */ });
test('二十四不数墙上有几部', () => expect(JSON.stringify(c.talks['screening-room:keeper'])).not.toMatch(/[两三四五]部|\b(two|three|four|five)\b/i));
// rooms.test.ts
test('海报按实际数量居中', () => { /* 放映室给 1、2、5 张：各张 z 的平均值都等于 SHIFT */ });
test('钥匙拿走以后娃娃坐正了', () => { /* sync 前 rotation.z 不为 0，sync({ lit: ['anime-room'] }) 后为 0 */ });
// model.test.ts：THINGS 每件都着地、在画面里（现有写法）；娃娃有 2 只眼睛、2 条辫子、2 朵花（userData.part）
```

- [ ] **Step 2: 运行，确认失败**，再实现，再运行 `npm test && npx playwright test anime-room screening-room a11y`
- [ ] **Step 3: 看图**　娃娃单独截一张，和照片并排比：不看说明，认得出是同一只。`measure.mjs anime-room` ≤16 ms。
- [ ] **Step 4: 提交**　`feat: the anime moves downstairs`

---

### Task 6: 沉思阁

**Files:**
- Create: `src/rooms/{contemplation,whether}.ts`、`src/ui/{Letter,Thoughts,Paper}.tsx`、`content/talks/contemplation.yaml`、`content/works/paper-{1-failure-of-the-form,2-self-control,3-conceptual-omission}.yaml`、`content/papers/{failure-of-the-form,self-control,conceptual-omission}.en.md`、`content/thoughts/{01-again,02-rules,03-unsaid}.yaml`、`content/bottles/13-question.yaml`、`tests/unit/prose.test.ts`、`tests/e2e/contemplation.spec.ts`
- Modify: `src/game.ts`、`src/ui/{App,Bottles}.tsx`、`src/ui/styles.css`、`src/rooms/{bookshop,key,index}.ts`、`content/talks/bookshop.yaml`、`content/{keys,keepers,places,ui}.yaml`

**Interfaces:**
- Consumes: `Work.text`、`Work.abstract`、`Choice.read`
- Produces:

```ts
// game.ts：Panel 加 'thoughts' | 'paper'
export interface Game { /* 原有 */ thought: Signal<string | null>; paper: Signal<string | null> }
// ui/Letter.tsx（从 Bottles.tsx 移出，瓶子、短文、论文共用）
export type Block = { head: boolean; runs: { text: string; italic: boolean }[] };
export function blocks(text: string): Block[];                                           // 空行分段，`## ` 开头是小标题，`*…*` 是斜体；其余原样
export function Letter(props: { content: Content; lang: Lang; title: Text; date?: string; image?: string; body: Partial<Text> }): JSX.Element;
```

`choose` 遇到 `read`：`paper` 设为这件作品，打开 `paper` 面板；对话停在原处，关掉面板接着说。`touch('contemplation:unanswered')` 先听那段话，再打开 `thoughts`（写法同沙滩上的瓶子）。`buildContemplation(works, now)`；墙 `west`（4，`folders`）。

**三篇论文**：原文由用户给出，在仓库外，只读。转成 `.en.md` 时一字不改（包括语法），只做三件事：标题行移到 `title`；独立成行的斜体或粗体小标题写成 `## `；去掉老师的名字、课程编号、交作业的日期和末页的署名。正文里的斜体照原文保留，参考文献保留。转换在临时目录里做，脚本不进仓库；转完和原文逐词比对，差别只能是上面去掉的那几行。

| 编号 | 标题 | 年份 | `note`（哪门课） |
|---|---|---|---|
| `failure-of-the-form` | 理型的失败：反驳柏拉图的正义理型 / Failure of the Form: A Refutation of Plato’s Form of Justice | 2025 | Great Philosophers 课的期中论文。 / A midterm essay for Great Philosophers. |
| `self-control` | 自制是意志的骗局吗？——评尼采的主人道德 / Is Self-control the Will’s Deception? — A Critique of Nietzsche’s Master Morality | 2025 | 同一门课的期末论文。 / The final essay for the same course. |
| `conceptual-omission` | 概念遗漏 / Conceptual Omission | 2026 | 心灵哲学课的期末论文。 / A final paper for Philosophy of Mind. |

第三篇原文没有标题，暂用文中的核心概念。摘要（草稿）：

- `failure-of-the-form`
  - zh：苏格拉底说正义是一个理型，永恒而且唯一。这篇文章分四步反驳：在不同的语言游戏里，“正义”指的不是同一件事；人的理性定不出它们之间的分量；就算有完美的理智，它也总站在某个叙事里；一个无法证伪的理型，也没有什么可讨论的。剩下能做的，是说清楚一个词在此时此地怎么用。
  - en：Socrates calls justice a Form, eternal and single. This essay argues against that in four steps. “Justice” means different things in different language-games; human reason can’t settle the balance between them; even a perfect intellect would be reasoning from inside some narrative; and a Form nobody could falsify leaves nothing to discuss. What’s left is to say clearly how a word is being used, here and for now.
- `self-control`
  - zh：尼采把自制算作主人道德的一部分。这篇文章认为，那是意志最狡猾的骗局：它做到的正是奴隶想要的，让彼此无害；骄傲底下是恐惧，只不过怕的是输，不是受伤；它还得借用奴隶的那个虚构，把“做的人”和“做的事”分开。所以奴隶的胜利不全是从外面打进来的。
  - en：Nietzsche counts self-control as part of master morality. This essay calls it the will’s most cunning deception. It does what the slaves want done, which is to make everyone harmless. Under the pride there’s fear, though of losing rather than of harm. And it borrows the slaves’ own fiction, a doer who stands apart from the deed. So the slave revolt wasn’t won only from outside.
- `conceptual-omission`
  - zh：为什么我们会觉得，一种颜色非得亲眼看过才知道它什么样？这篇文章不问这个直觉对不对，只问它从哪儿来。概念总比眼睛分得出的差别宽，所以总要漏掉一点；每次亲眼一看，漏掉的又补上了。次数多了，我们就相信有些事只能亲自看见。
  - en：Why does it seem that you have to see a colour for yourself to know what it looks like? This paper doesn’t ask whether the intuition is right, only where it comes from. Concepts are broader than the differences our eyes can tell apart, so something is always left out, and seeing puts it back. After enough of that, we come to believe some things can only be known by looking.

现在这三篇都自己写 `talk`，不用自动生成的那份：旁白一句，内心声音一两句，反问问一句，然后是“看摘要。”、“读全文。”、“放回墙上。”。反问的问题取自文章自己回应过的反驳，不替用户回答：

| 论文 | 反问 | 插话的声音 |
|---|---|---|
| `failure-of-the-form` | “要是把所有的说法都摆平了，摆平它们的那个，算不算又一种说法？” / “If something weighed every story fairly, wouldn’t that be one more story?” | 审判、奥卡姆剃刀 |
| `self-control` | “你忍住的时候，忍的那个和被忍的那个，是同一个你吗？” / “When you hold yourself back, is the one holding the one being held?” | 逻辑思维、独处 |
| `conceptual-omission` | “你说‘就是这种红’的时候，除了指给我看，还说了什么吗？” / “When you say ‘this exact red’, have you told me anything, apart from where to look?” | 标新立异、快门 |

**阅读面板** `Paper`：标题、年份、全文；一行不超过 68 个字符，面板内滚动，打开时在最上面，小标题用 `h4`。原文只有英文时，中文界面注明“只有英文”，正文标 `lang="en"`。

**空画框**：西墙四个位置，有论文的挂论文（宽 0.78、高 1.05，标题和年份印在纸上），其余是空画框。空的合成一个热点 `contemplation:frames`；四篇都有时没有这个热点。现在是三篇加一个空的。

**`contemplation.yaml`**：

| 对话 | 名字 | 要点 |
|---|---|---|
| `keeper` | 反问 / Whether | 只提问，从不回答；说完要等沙子漏完。除旁白和内心声音外，它的每一句都以问号结尾。`start`、`back`、`look`、`whose`（“店主是不是也问过你这句？”）、`papers`（“写完的那一刻，是问题没有了，还是你不问了？”）、`drawers`、`hint`、`after` |
| `frames` | 空画框 / Empty frame | 擦得很干净，像有人每天来看一眼。反问：“这一个，你打算什么时候挂上来？”文字不说有几个，空一个或空四个都成立 |
| `answered` | “已回答” / “Answered” | 抽屉是空的，底板磨得很亮。逻辑思维：“有人经常来确认它是空的。” |
| `unanswered` | “未回答” / “Unanswered” | 塞得满满的，打开短文面板 |
| `unasked` | “不该问” / “Better not asked” | 标签比另外两只新。没有人拉开过。选项“拉开它。” → `open`：里面没有问题，只有一把钥匙 → “收好钥匙。” 拿走以后：空了，和“已回答”一样空 |
| `candle` | 烛台灯 / Candle lamp | 全房间只有这一盏，用螺丝拧在桌上 |
| `chair` | 高背椅 / High-backed chair | 只有一把。独处 |
| `folders` | 文件柜 / Folder case | 展柜 |
| `ladder`、`greenlamp`、`redlamp`、`door`、`lit` | | 每段写新句子 |

卡住时问反问 → `hint`：“三只抽屉，你拉开过几只？” / “Three drawers. How many have you opened?”

**短文**（草稿，只有问题，每篇 60～150 个汉字）：`again` 重看一部电影，变的是它还是我；`rules` 规则是先有的，还是玩着玩着才有的；`unsaid` 说不出来的事，是话不够用，还是本来就不必说。面板没有短文时写“还空着”。

**钥匙**：匙柄是一个没画完的圆，留着一道缺口。记忆：“匙柄是一个没画完的圆。手指转到缺口那里，会自己停一下。” / “The bow is a circle nobody finished. Your finger stops by itself when it gets to the gap.”
**画面**：墨绿近黑，一盏灯。北：抽屉柜（三只大抽屉，铜标签框）、反问在右；东：高背椅、小桌和灯、绿灯；西：四个画框、文件柜；南：门、梯子。暗的地方仍要看得清东西的轮廓。**反问**：身体是一只大沙漏，黄铜框，三足底盘；上半只玻璃球里浮着两点光当眼睛，说话时沙子往上走。
**书店**：`bookshop:hatch`（约 0.4, 0, −1.1），边缝几乎没有光。索引第一次打招呼加一句：“脚下另有一室，专收没有答案的。” / “There is a further room below, for matters without answers.”
**瓶子** `13-question`（`hasKey: contemplation-key`，草稿）：没问出口的 / The one I didn’t ask。问一句话在嘴边停住以后去了哪里。

- [ ] **Step 1: 写失败的测试**

```ts
// prose.test.ts
test('小标题、分段、斜体；别的符号原样留着', () => {
  expect(blocks('## One\n\nIn *Republic*, 2 * 3.\n\nTwo¹')).toEqual([
    { head: true, runs: [{ text: 'One', italic: false }] },
    { head: false, runs: [{ text: 'In ', italic: false }, { text: 'Republic', italic: true }, { text: ', 2 * 3.', italic: false }] },
    { head: false, runs: [{ text: 'Two¹', italic: false }] }]);
});
// content.test.ts：describe.each 加 contemplation；它允许重点墙为空，但要有 `${id}:frames`
test('论文都有摘要和全文，全文里没有交作业用的信息', () => {
  const p = c.works.filter((w) => w.kind === 'paper'); expect(p.length).toBeGreaterThan(0);
  for (const w of p) { expect(w.abstract, w.id).toBeTruthy(); const t = w.text!.en ?? w.text!.zh!; expect(t.length, w.id).toBeGreaterThan(1000); expect(t).not.toMatch(/Professor|PHIL \d|Identification page|Alexander/); }
});
test('反问只提问', () => { /* contemplation 的全部对话和三篇论文的对话里，who 是 whether 的每一句：zh 以 ？ 或 ？” 结尾，en 以 ? 或 ?” 结尾 */ });
// rooms.test.ts：沉思阁另用假论文各建一次
test('空画框跟着论文变少', () => { /* 0、1、3、4 篇：论文热点 0、1、3、4 个；frames 热点 有、有、有、无；四篇都完整入镜、没有东西挡住 */ });
// contemplation.spec.ts
test('点画框，看摘要，读全文，关掉以后回到对话', async ({ page }) => { /* 中文界面：有“只有英文”，正文 lang="en"，打开时 scrollTop 为 0；按 Esc 关，焦点回到“读全文。” */ });
test('“未回答”里能读到短文，读完能回到列表', async ({ page }) => {});
test('拉开“不该问”，拿到钥匙', async ({ page }) => {});
```

  “写了对话的东西都摆出来了”这一条，对 `frames` 只在墙没放满时要求。

- [ ] **Step 2: 运行，确认失败**，再实现，再运行 `npm test && npx playwright test contemplation bookshop bottles a11y`
- [ ] **Step 3: 看图**　四个朝向、书店北面、阅读面板（1280×720 和 390×844）；`measure.mjs contemplation` ≤16 ms。
- [ ] **Step 4: 提交**　`feat: a room for questions`

---

### Task 7: 编曲间和播放

**Files:**
- Create: `src/audio/player.ts`、`src/ui/{Tracks,NowPlaying}.tsx`、`src/rooms/{composition-room,computer,rest,midi,headphones}.ts`、`content/tracks.yaml`、`public/songs/{ambience,plato,nietzsche,wittgenstein,benjamin,sartre}.mp3`、`content/talks/composition-room.yaml`、`content/bottles/14-dust.yaml`、`tests/unit/player.test.ts`、`tests/e2e/composition-room.spec.ts`
- Modify: `src/game.ts`、`src/main.tsx`、`src/ui/{App,Place}.tsx`、`src/ui/styles.css`、`src/rooms/{types,workshop,model,key,index}.ts`、`content/talks/workshop.yaml`、`content/{items,keys,keepers,places,ui}.yaml`

**Interfaces:**
- Consumes: `Content.tracks`
- Produces:

```ts
// player.ts
export interface Player { clock: Signal<{ at: number; length: number }>; load(url: string): void; run(yes: boolean): void; seek(at: number): void; stop(): void }
export function createPlayer(done: (ok: boolean) => void, make?: () => HTMLAudioElement): Player;   // 第一次 load 才建 Audio；播完 done(true)，文件坏了或浏览器不让放 done(false)
// game.ts：Panel 加 'tracks'
export interface Game { /* 原有 */ track: Signal<{ id: string; on: boolean } | null>; failed: Signal<string | null>;
  play(id: string): void;                                                                  // 换一首就从头放；同一首在播放和暂停之间切换
  silence(ok?: boolean): void }                                                            // 停；ok 为 false 时记进 failed
// rooms/types.ts
export interface Outside { /* 原有 */ playing: boolean }
// computer.ts
export function buildComputer(kit: Kit, parent: THREE.Object3D): { update(t: number, playing: boolean, calm: boolean): void };
```

`main.tsx` 用一个 `effect` 把 `track` 接到播放器，`App` 多收一个 `player`，`Tracks` 从它读进度。`arrive`、`openMap`、`restart` 都调用 `silence()`。有曲子在放时潮声暂停，停了以后恢复。

**六首曲子**：从用户给的六个 mp3 原样复制，只改文件名，不重新编码；原文件只读。都是 320 kbps，没有内嵌标签，一共 22 MB，最大的 5.6 MB。顺序是 ambience 在前，其余按哲学家出生先后：

| 编号 | 名字 | 原文件 | 长度 |
|---|---|---|---|
| `ambience` | ambience / ambience | `ambience.mp3` | 2:24 |
| `plato` | 柏拉图 / Plato | `柏拉图.mp3` | 0:28 |
| `nietzsche` | 尼采 / Nietzsche | `尼采.mp3` | 1:22 |
| `wittgenstein` | 维特根斯坦 / Wittgenstein | `维特根斯坦.mp3` | 1:13 |
| `benjamin` | 本雅明 / Benjamin | `本雅明.mp3` | 2:13 |
| `sartre` | 萨特 / Sartre | `萨特.mp3` | 1:28 |

不写年份，也不写为什么编。`places.yaml` 里 `composition-room` 写 `walls: []`。

**电脑** `composition-room:computer`：先听那段话，再打开 `tracks` 面板（写法同沙滩上的瓶子）。面板做成一个简单的旧软件窗口：每首一行，左边是播放或暂停的按钮（名字“播放 柏拉图” / “Play Plato”），中间名字，右边长度；正在放的那一行下面多一条进度，是可以拖的 `<input type="range">`，读屏读作“0:12，共 0:28”。还没开始响时那一行写“正在读取” / “Loading”。`failed` 的那行写“放不出来” / “It won’t play”，再点一次会重试。没有曲子时写“还空着”。关掉面板曲子继续放。

**`NowPlaying`**：面板关着、曲子在放时，画面左下一条“正在放：〈名字〉” / “Playing: 〈name〉”和“停” / “Stop”按钮，不移动焦点。

**`composition-room.yaml`**：

| 对话 | 名字 | 要点 |
|---|---|---|
| `keeper` | 休止 / Rest | 盖着防尘布，一直在睡，只说梦话。你说什么它都接不上，但有时接得很巧。`start`、`back`、`look`（掀起一角，摆杆停在正中）、`whose`、`hint`、`after` |
| `computer` | 电脑 / Computer | 屏幕上一层灰，碰一下，醒得很慢。桌面很空，只有几个音频文件，差不多都是人名。逻辑思维：“有两个名字，隔壁墙上也有。”节拍：“别念名字了，点一个。” |
| `midi` | MIDI 键盘 / MIDI keyboard | 看过即想起来。落着灰。选项“弹一遍音阶。” → `scale`：别的键都有反应，只有一个按不下去。选项“看看那个键下面。” → `under`：英文里 key 一语双关 → “收好钥匙。” 拿走以后，每个键都按得下去 |
| `headphones` | 耳机 / Headphones | 看过即想起来。插头拔着，戴上还是能听见一点什么。节拍说是你自己的 |
| `calendar` | 日历 / Calendar | 停在很久以前的一页，页码被晒得看不清。拖延没有说话 |
| `score` | 谱纸 / Music paper | 谱架上一张五线谱，开头画了一个休止符，后面全空着。内陆帝国：“也可能已经写完了。” |
| `foam` | 墙上的海绵 / Foam on the walls | 隔音。平衡感：海的声音还是进得来 |
| `ladder`、`greenlamp`、`redlamp`、`door`、`lit` | | 每段写新句子 |

选项文字统一用“你有没有见过一把钥匙？”，休止用梦话回答：“……第七个音……没有睡醒……” / “…the seventh note… isn’t awake yet…”。选项“再弹一遍音阶。”要一直都在，不看提示也能找到。

**物品**：`midi`，记忆“它自己不会响。要有人先想好要说什么，再按下去。” / “It makes no sound by itself. Somebody has to know what they mean first, and then press.”；`headphones`，记忆“戴上它，世界就只剩里面那一点声音。现在里面也很安静。” / “Put them on and the world shrinks to whatever’s inside. Just now that’s quiet too.”
**钥匙**：匙柄是四分休止符，匙齿像一组钢琴键。记忆：“匙柄是一个休止符。它不是没有声音，是轮到安静了。” / “The bow is a rest. It isn’t the absence of a note. It’s the quiet’s turn.”
**画面**：灰紫。北：一张长桌，中间是电脑（方形显示器和主机），前面是键盘，左边挂着耳机，两侧各一只音箱，其中一只盖着防尘布；休止在右，盖着布。一进门就看得见电脑，屏幕留一点微光。西：谱架和谱纸、海绵墙、红灯；东：日历、绿灯；南：门、梯子。桌面、布上有一层灰。放曲子时，屏幕上的波形起伏，休止的摆杆跟着晃；波形是画出来的，不分析音频。**休止**：身体是梯形木壳节拍器，摆杆是它的脸，坠子上一道闭着的眼缝；平时极慢地晃，说梦话时停下。
**工作室**：`workshop:hatch`（约 −0.35, 0, −1.1），边缝漏淡紫光。草稿第一次打招呼加一句：“下面那间很久没开灯了。这句不改。” / “Nobody’s had the light on down there for a long time. I’m leaving that one as it is.”
**瓶子** `14-dust`（`hasKey: composition-room-key`，草稿）：很久没打开的软件 / The program I haven’t opened。以前编过曲，很久没弄了；问停下来的东西算不算还在。

- [ ] **Step 1: 写失败的测试**

```ts
// player.test.ts，假的 Audio 记录 src、play、pause
test('点播放之前不建 Audio，也不下载', () => {});
test('换一首时前一首停下；停了以后，晚到的 play 失败不算新的结束', () => {});
test('播完 done(true)；文件坏了、浏览器不让放 done(false)', () => {});
// game.test.ts
test('同一首在播放和暂停之间切换，换一首从头放', () => {});
test('换房间、开地图、重新开始都停；关掉面板不停', () => {});
test('放不出来的记下来，再点一次会清掉重试', () => {});
// content.test.ts
test('音阶不看提示也弹得到，钥匙就在那个键下面', () => { /* 从 composition-room:midi 的 start 出发，不满足任何条件也走得到 gives: composition-room-key */ });
test('曲子都有音频文件，长度和文件一致', () => { /* mp3 才查长度：逐帧读 mp3 的帧头累加时长，和 length 相差不到 1 秒 */ });
// rooms.test.ts：键盘的白键和黑键按两组一循环排对（每八度 7 白 5 黑）；电脑一进门就完整入镜、不被挡；sync({ playing: true }) 后屏幕在动，calm 时不动；model.test.ts 加 midi、headphones
// composition-room.spec.ts
test('点电脑，选一首，暂停，换一首，离开房间就停', async ({ page }) => { /* 选曲之前没有 /songs/ 的请求；选了柏拉图只请求 plato.mp3；关掉面板后“正在放”还在；回地图后没有了 */ });
test('音频打不开时，那一行写着放不出来，别的还能放', async ({ page }) => { /* 拦截 nietzsche.mp3 返回 404 */ });
test('弹音阶，拿到钥匙；道具栏里有键盘和耳机', async ({ page }) => {});
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/player.test.ts tests/unit/game.test.ts tests/unit/content.test.ts`
- [ ] **Step 3: 播放和曲目面板，提交**　`feat: pick a track and play it`
- [ ] **Step 4: 文案、画面、模型**
- [ ] **Step 5: 运行，确认通过**　`npm test && npx playwright test composition-room workshop a11y`
- [ ] **Step 6: 看图**　四个朝向、工作室北面、曲目面板、两件物品；`measure.mjs composition-room` 和 `items` ≤16 ms。
- [ ] **Step 7: 提交**　`feat: the room nobody has played in for a while`

---

### Task 8: 连起来走一遍

**Files:**
- Modify: `content/bottles/03-finder.yaml`、`content/ui.yaml`、`src/ui/Place.tsx`、`tests/e2e/{playthrough,map,a11y,character}.spec.ts`、`tests/e2e/steps.ts`、`tests/unit/content.test.ts`

- **“写给捡到的人”** 改写：每间房下面还有一间，掀开地板上的暗格就能下去，不用钥匙；游戏和动漫都在下面。
- **焦点**：进了新地点，焦点若落在 `body` 上，就移到画面标题（`h1`，`tabIndex={-1}`）；有人先开口时，焦点仍在对话选项上，和现在一样。
- **走完全程的测试**分成两段同时跑：地上四间从“醒来”开始；地下四间从四把钥匙的存档开始，从唱片店掀开暗格下去，走走廊去其余三间，最后一把由走廊的 `aft` 门验收。

- [ ] **Step 1: 写失败的测试**

```ts
// content.test.ts
test('一开始就说明有地下，游戏和动漫在下面', () => { const b = c.bottles.find((o) => o.id === 'finder')!; expect(b.body.zh).toMatch(/暗格[\s\S]*游戏[\s\S]*动漫/); expect(b.body.en).toMatch(/hatch[\s\S]*games[\s\S]*anime/i); });
test('地上每间房的机器人第一次打招呼都提到脚下', () => { /* 四间房 keeper.start：zh 含“脚下”或“下面”，en 含 below|under|down */ });
test('八间房都有钥匙、有暗格或梯子，瓶子全部等得到', () => {});
// playthrough.spec.ts
//   地下：道具栏 8 格全满、物品 4 件；`aft` 门说“还没到换班的时候”；B1 地图四间都写“已点亮”
// map.spec.ts：去掉 Task 2 留下的 test.fixme
test('只用键盘下楼、过走廊、从另一间上来，焦点一直看得见', async ({ page }) => { /* 每到一处 document.activeElement 不是 body，且在视口内 */ });
// character.spec.ts：菜单一行的测试加五个新地点
// a11y.spec.ts：五个新地点、B1 地图、短文面板、论文全文、曲目面板、播放条
```

- [ ] **Step 2: 运行，确认失败**，再实现
- [ ] **Step 3: 运行，确认通过**　`npm test` 和 `npx playwright test` 全部
- [ ] **Step 4: 提交**　`feat: the lower deck, end to end`

---

### Task 9: 收尾

**Files:**
- Modify: `README.md`、`scripts/measure.mjs`、`public/covers/README.txt`、`package.json`（版本 0.4.0）

- [ ] **Step 1: 性能**　`measure.mjs` 的用法说明和存档加新房间、八把钥匙、四件物品。没单独量过的 `screening-room`、`record-shop` 重量一次（多了暗格）。一次一个，每帧 ≤16 ms；超出先减阴影和小零件，再减贴图。
- [ ] **Step 2: 体积和构建**　`npm run build && node scripts/check-size.mjs`，≤500 KB。
- [ ] **Step 3: 说明**　README 写清：怎么加游戏（写 `wall`）、论文（不用写对话，全文放 `content/papers/`）、曲子（写进 `tracks.yaml`，音频放 `public/songs/`）、短文；条件表加 `allKeys`、`been`；更新性能表和当前进度。
- [ ] **Step 4: 全部测试**　`npm test` 和 `npm run e2e`
- [ ] **Step 5: 自己走一遍**　中英文各一遍；另用一份第三期的旧存档打开一次；手机尺寸走一遍地下。
- [ ] **Step 6: 提交**　`docs: how to hang a paper and add a song`

结束后请没参与实现的人按 `Review Focus` 复查整条分支，再交给用户看。合并和推送另行询问。

## 留给用户的事（不阻塞）

- 六款游戏的竖版主视觉（2:3）。
- 论文：心灵哲学那篇的标题；三篇的中文标题和摘要草稿改到满意。
- 曲子：想加年份或一句话随时说；`ambience` 想要中文名也可以。
- 推送以后，三篇全文和六首音频任何人都能看到、下载。不想公开的，推送之前告诉我。
- MIDI 键盘和耳机的照片：没有的话按普通款式建模，文字里不写型号和键数。
- 改 4 只新瓶子和 3 篇短文的草稿。
- 《SeaBed》的年份按日本 PC 版写 2016；如果你认的是别的版本，改一个数字。
