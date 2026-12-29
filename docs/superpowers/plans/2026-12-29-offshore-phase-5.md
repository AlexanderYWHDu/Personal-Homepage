# 离岸 第五期（结局与发布）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 八把钥匙打开走廊后面的动力室，炉边最后一瓶里的钥匙打开前面的船长室，读完日志到达结局；岛随之起几处变化；网站准备好，能发布到 GitHub Pages。

**Architecture:** 两扇门沿用编号 `aft`、`fore`，变成“有条件才能进”的普通地点，名字随进度换一次。日志是一段普通对话，最后一页是一个面板，面板第一次打开就算到达结局。结局之后的变化都走现有的 `instead` 和条件，只多一个 `ended`。发布用 GitHub Actions，推送到 `main` 就会上线，所以工作流最后才进 `main`。

**Tech Stack:** 与前四期相同（TypeScript strict、Vite 8、Three.js 0.188、Preact + signals、yaml、zod、Vitest、Playwright），不加依赖。

**Spec:** `docs/superpowers/specs/2026-12-28-offshore-design.md`（版本 2），第 1、4.4、4.5、4.6、6.4、6.5、8、9、11 节

## Global Constraints

- 原创作品：机器人、台词、界面、版式全部原创。
- 每条文字都有 `zh` 和 `en`，英文按语气重写。漂流瓶可以只有一种语言。
- 没有鉴定、战斗、失败、经验值；没有“烧不烧”的选择，没有燃料倒计时，访客的瓶子不会被烧掉。
- **谁在什么时候说破：** 动力室之前只给暗示；动力室说破岛在航行、烧的是瓶子，不说谁装的瓶子；船长室说破店主是谁、为什么失忆、谁决定出航。目的地留空，没有人知道。为什么出航留悬念。
- 机器人只叫主角“你”，叫店主“店主”；它们都没认出店主。
- 动力室进去后才用真名，船长室拿到钥匙后才用真名；之前地图、门牌、提示、读屏名称都只写“锁着的门 / A locked door”，读屏名称补方位。
- 名字只从 `content/me.yaml` 取。
- 用户的经历只写设计文档 6.4 和 5.2 列出的事实。日志写的是这条船的事，不写成用户的真实经历。出发地、出发日期没给就写成被水泡开，不编。
- 字体和脚本全部自带，运行时不请求任何第三方域名。
- 每帧不超过 16 毫秒（用户现在的电脑）；首屏资源 gzip 后不超过 500 KB；房间按需加载。
- 全程键盘可玩；对比度达到 WCAG AA；`prefers-reduced-motion` 时画面静止，名字直接显示，不做浮现。
- 旧存档直接能用。
- 合并、推送、打开 Pages 都要先问用户。

## Review Focus

1. 第四期就集齐八把钥匙的旧存档回来：告诉他门能开了，B1 地图上那扇门亮着，点得进去；不补弹一串旧提示。（Task 1、Task 2）
2. 有人把 `?place=fore` 或 `?place=aft` 的链接发给还没玩到的朋友：不剧透，停在标题页。（Task 2、Task 3）
3. 网站放在 `/Personal-Homepage/` 这样的子路径下：房间、字体、图片、曲子、图标都加载得到。（Task 7）
4. 日志读到一半刷新、合上日志走开、最后一页开着时关掉浏览器：没看到最后一页就不算结局，看到了就算；回来都能接着读，最后一只瓶子不丢也不重复。（Task 4）
5. 用户只填了出发日期没填出发地，或反过来，或地名很长：填了的照写，没填的写成被水泡开，手机竖屏上也不溢出。（Task 4）

## 文件结构

| 路径 | 职责 |
|---|---|
| `src/content/{types,validate}.ts` | 地点的进入条件和两个名字、`ended` 条件、`page` 选项、瓶口熏黑、`{name}`、出发地和日期 |
| `src/state/{progress,save}.ts` | `ended`；门能不能开；`canGo` 加条件 |
| `src/game.ts` | 门开了的提示、点门进去、`finish()` |
| `src/ui/names.ts` | `placeName`：地点此刻叫什么，全站只从这里取 |
| `src/ui/Voyage.tsx`（新） | 日志最后一页 |
| `src/ui/chart.ts`、`MapView.tsx` | 亮起的门、尾流、坐标 |
| `src/rooms/engine-room.ts`、`ballast.ts`（新） | 动力室、压舱 |
| `src/rooms/captains-room.ts`（新） | 船长室 |
| `src/rooms/{corridor,shore,key,index,types}.ts` | 门的状态、熏黑的瓶口、第 9 把钥匙的匙柄（小舵轮） |
| `content/talks/{aft,fore}.yaml`、`content/bottles/15-rest.yaml`（新） | 文案 |
| `.github/workflows/pages.yml`、`public/{favicon.svg,share.jpg}`（新）；`vite.config.ts` 里的网址 | 发布 |

地点（文件里的编号不变，旧存档和地图位置都不动）：

| 编号 | 打开前 | 打开后 | 能进的条件 | 改名的条件 |
|---|---|---|---|---|
| `aft` | 锁着的门 / A locked door | 动力室 / Engine room | `allKeys: true` | `been: aft` |
| `fore` | 锁着的门 / A locked door | 船长室 / Captain’s room | `hasKey: fore-key` | `hasKey: fore-key` |

**第 9 把钥匙：** `keys.yaml` 加 `fore-key`（`place: fore`，船长室的钥匙 / The key to the captain’s room），但 `places.yaml` 里 `fore` **不写** `key`。于是 `allKeys`、走廊的锁孔、道具栏的八个空格、“已点亮”都不用改，仍然只认八间房。

---

### Task 1: 门的条件、两个名字、到过结局

**Files:**
- Modify: `src/content/{types,validate}.ts`、`src/state/{progress,save}.ts`、`src/ui/names.ts`、`src/ui/{Place,MapView,Items}.tsx`、`src/game.ts`、`src/main.tsx`、`content/{places,keys,me}.yaml`、`content/bottles/01-introduction.yaml`
- Test: `tests/unit/{validate,progress,save,names（新）,game}.test.ts`、`tests/unit/fixture.ts`

**Interfaces:**
- Produces:

```ts
// types.ts
interface Place { /* … */ needs?: Needs; before?: { name: Text; until: Needs } }
interface Needs { /* … */ ended?: true }
interface Choice { /* … */ page?: true }                       // 翻开日志最后一页；与 go/end/… 恰好写一个
interface Bottle { /* … */ soot?: true }
interface Content { me: { name: string; from?: Text; date?: string } /* … */ }
// progress.ts
interface Progress { /* … */ ended: boolean }                  // v 仍是 1
export function isReady(c: Content, p: Progress, placeId: string): boolean;   // 有 needs，而且已满足
// canGo 另加：place.needs 必须满足
// names.ts
export function placeName(c: Content, p: Progress, placeId: string, lang: Lang): string;
export function thingName(c: Content, p: Progress, talk: string, lang: Lang): string;   // 多一个参数；corridor:fore / corridor:aft 改名后用 placeName
// game.ts
interface Notice { kind: 'bottle' | 'item' | 'door'; id: string }
interface Game { /* … */ openMap(level?: 'ground' | 'below'): void; level: Signal<'ground' | 'below' | null>; finish(): void }
```

规则：
- 校验时把对话和瓶子里的 `{name}` 换成 `me.name`；第一只瓶子的正文改用 `{name}`。
- 校验：有 `needs` 的地点不要求写 `key`；`keys.yaml` 里每一把钥匙都要有对话给出；地点 `needs.hasKey` 的那把钥匙，不能只在这个地点自己的对话里给。`before.until`、`needs` 里的编号照现有规则检查。
- `me.yaml` 的 `from`（中英两份）和 `date`（加引号的字符串，规则同瓶子的日期）都可不写。
- `game.enter(id)` 对条件没满足的地点什么也不做。`game.touch('corridor:<地点>')`：那个地点去过、现在也进得去，就直接进；否则听对话。
- 走进度的 `move()` 里，`needs.allKeys` 的地点从进不去变成进得去时，加一条 `door` 提示，排在同时来的瓶子前面。`resume()` 时，如果这样的门能开却从没进去过，也提示一次。点开提示就打开 B1 地图。`fore` 不走这条：钥匙弹窗已经说了。
- `?place=` 只接受现在进得去的地点（没有 `needs`，或已满足），否则当作没写。
- `openMap(level)` 记下要停在哪一层；不写就是 `null`，照旧停在访客所在的那层。
- `finish()`：`ended = true`，走 `move()`，重复调用没有效果。重新开始会清掉 `ended`。
- 道具栏：`p.keys` 里那些不属于任何 `place.key` 的钥匙，各自单独一格排在后面，拿到才显示；“有些格子是空的”只看前八格。

- [ ] **Step 1: 写失败的测试**

```ts
// progress.test.ts（夹具加 aft、fore、fore-key）
test('进不去的门，走过走廊也进不去；条件满足就进得去', () => {
  const p = { ...fresh(), visited: ['corridor'] };
  expect(canGo(c, p, 'aft')).toBe(false); expect(canGo(c, withAll(p), 'aft')).toBe(true); expect(canGo(c, withAll(p), 'fore')).toBe(false);
});
test('第九把钥匙不影响“集齐”：少一把房间钥匙，拿着它也不算齐', () => {});
test('ended 条件只在到过结局后满足', () => {});
// save.test.ts
test('没有 ended 的旧存档读成 false，写坏的也是', () => {});
test('重新开始清掉 ended', () => {});
// names.test.ts
test('两扇门：打开前都叫锁着的门，打开后各叫各的，走廊里的牌子跟着变', () => {
  expect(placeName(c, withAll(fresh()), 'aft', 'zh')).toBe('锁着的门');
  expect(placeName(c, { ...fresh(), visited: ['aft'] }, 'aft', 'zh')).toBe('动力室');
  expect(thingName(c, takeKey(fresh(), 'fore-key'), 'corridor:fore', 'en')).toBe('Captain’s room');
});
// validate.test.ts
test('{name} 换成 me.yaml 的名字，对话和瓶子都换', () => {});
test('没有对话给出的钥匙、把自己锁在里面的钥匙，都报错', () => {});
test('me.yaml 的 from 缺一种语言就报错；两项都不写可以', () => {});
// game.test.ts
test('第八把钥匙到手，提示门能开了，排在瓶子前面；点开就是 B1 地图', () => {});
test('八把钥匙齐全的旧存档，继续时提示一次；进去过以后不再提示', () => {});
test('进不去的地点，enter 不动；去过的门再点一次直接进', () => {});
test('finish 只算一次', () => {});
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/{progress,save,names,validate,game}.test.ts`，新测试红，旧的绿。
- [ ] **Step 3: 实现**。这一步 `aft`、`fore` 仍是 `open: false`，等房间做好再开；上面的测试用夹具。
- [ ] **Step 4: 运行，确认通过**　`npm test`，`npx tsc --noEmit`
- [ ] **Step 5: 提交**　`feat: doors that need something, and what they are called`

---

### Task 2: 动力室

**Files:**
- Create: `src/rooms/{engine-room,ballast}.ts`、`content/talks/aft.yaml`
- Modify: `src/rooms/{index,types,key,corridor}.ts`、`content/{places,keepers,ui}.yaml`、`content/talks/corridor.yaml`、`src/ui/{MapView,Toast,Place}.tsx`、`src/ui/styles.css`
- Test: `tests/unit/{rooms,corridor,content,model}.test.ts`、`tests/e2e/engine-room.spec.ts`（新）、`tests/e2e/{map,playthrough}.spec.ts`

**Interfaces:**
- Consumes: `isReady`、`placeName`、`Notice.kind 'door'`
- Produces: `Outside { …; ready: string[] }`（现在进得去的、有条件的地点）；`buildEngineRoom(now: Outside): Room`；`buildBallast(kit): 机器人`，用法同其他七个；`KEY_SHAPES['fore-key']`：小舵轮。

**门开了：**
- 走廊的 `aft`：删掉“还没到换班的时候”。集齐后点门：八把钥匙一把一把转过去，“最后一把也响了。门往里让了一点，热气先出来。”门里一个很闷的声音：“压力，六。门，开。”选项“进去。/ Go in.”（`enter: aft`）和“再等等。/ Not yet.”。
- 画面：`ready` 含 `aft` 时门开一条缝，缝里的红光变亮；`ready` 含 `fore` 时船长室的手轮转过四分之一，门闩收回。
- 地图：`isReady` 而没去过的门亮灯，写“现在能开了 / It opens now”；去过以后不写状态。提示条：“地下那扇锁着的门，现在能开了 / That locked door downstairs opens now”。

**画面：** 锈橙。X 2.6，Z 2.6，H 2.6，没有窗，门在北墙。

| 朝向 | 有什么 |
|---|---|
| 南（船尾） | 炉子 `aft:furnace`：圆炉门，里面有余火；压舱站在左边；右边一只小架子，上面只有一只瓶子 `aft:last` |
| 东 | 四只大表 `aft:gauges`：航速、航向、里程、燃料。燃料表的指针贴着零，另外三只表都有读数；绿灯 |
| 西 | 一整面空瓶架 `aft:racks`，能放很多，现在全空，格口有黑印；红灯 |
| 北 | 门 `aft:door`；门边天花板上有一只漏沙的方口 `aft:chute`，正上方就是岸边 |

拿到钥匙后，`aft:last` 的瓶子开着口，空的。压舱：压力表当脸，指针会动，两只手是阀门轮。

**压舱：** 话少，只报数。它的每一行，中英文都带一个数。例：

| 问 | 压舱说 |
|---|---|
| 一进门 | “八把，齐了。航速，四节。航向，零。” |
| 岛在走？ | “一直在走。四节。没停过，零次。” → 旁白说破：这座岛是一条船 |
| 烧的是什么？ | “瓶子。一瓶，一段想法，或者一段记忆。一瓶，三海里。烧完，零。” |
| 谁送来的？ | “送的人，记录零条。只知道最近送来的，零瓶。” |
| 里程多少？ | “四位数的表，已经转了三圈。” |
| 沙滩上的那些？ | “不归我管。你的，一瓶都不烧。”（怎么漂回来的，留给日志说） |

**最后一瓶：** 旁白：瓶身贴着一张纸，“这瓶最后烧 / Burn this one last”。`trial`：“‘后’字下面那个‘口’没有封上。”（英文用 `last` 的 a。）压舱：“别的都烧了。这瓶，晃一次，响一声。金属，一件。没烧。”选项“能打开吗？”→ 压舱：“问的人，你是第一个。开。”→ `gives: fore-key`。拿到后：“燃料，零。航速，四节。……不合算。”内心声音 `whatif` 接一句：船没有停，也许它从来不只靠烧。只当疑问说，不下结论。

钥匙文字：“匙柄是一只小舵轮，磨亮的是同一侧。有人总往一个方向打。 / The bow is a tiny ship’s wheel, worn bright on one side. Somebody always turned it the same way.”

- [ ] **Step 1: 写失败的测试**

```ts
// content.test.ts
test('压舱只报数', () => { /* 它说的每一行：zh 含 [零一二三四五六七八九十两半] 或“第一个”，en 含 zero|one|two|…|ten|half|first|\d */ });
test('动力室说破岛在走、烧的是瓶子，不说是谁装的', () => {
  const said = JSON.stringify(talksOf('aft')); expect(said).toMatch(/船/); expect(said).toMatch(/瓶子/);
  expect(said).not.toMatch(/Alexander|\{name\}|船长|captain|店主是|你就是|是你装的|you filled|you are the owner/i);
});
test('不看提示也拿得到最后一瓶里的钥匙；拿走以后瓶子是空的', () => {});
test('动力室之前的文字都不说破岛是怎么回事', () => {
  /* 现有的禁词测试改成按阶段：排除 aft:*、fore:*、corridor:aft 里 allKeys 换上的那一段、needs 含 ended 的瓶子和只在 ended 时换上的段落、fore-key、places 的 name（改查 before.name）、
     ui 里以 aft、fore、voyage 开头的键。其余内容照旧一个禁词都不许有 */
});
// rooms.test.ts：engine-room 四个朝向的物品都不被挡，压舱整个入镜；sync 后瓶子变空；calm 时余火不闪
// corridor.test.ts：ready 含 aft 时门缝打开、fore 不动；反过来也一样；锁孔仍是八个
// engine-room.spec.ts
test('八把钥匙的旧存档：继续，看到提示，点开是 B1，门亮着，点进动力室', async ({ page }) => { /* 进去之前页面上没有“动力室”，进去之后标题和地图都写动力室 */ });
test('没集齐就打开 ?place=aft，停在标题页，页面上没有“动力室”', async ({ page }) => {});
test('打开最后一瓶，拿到第九把钥匙，道具栏多出第九格', async ({ page }) => { /* 拿之前 key-slot 是 8 个，拿之后 9 个 */ });
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现，把 `aft` 打开**（`open: true`）
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test engine-room map playthrough a11y`
- [ ] **Step 5: 看图**　四个朝向、走廊南面开和不开、钥匙弹窗；`node scripts/measure.mjs aft` ≤16 ms。
- [ ] **Step 6: 提交**　`feat: what keeps the floor warm`

---

### Task 3: 船长室

**Files:**
- Create: `src/rooms/captains-room.ts`、`content/talks/fore.yaml`（除日志外的部分）
- Modify: `src/rooms/index.ts`、`content/{places,ui}.yaml`、`content/talks/corridor.yaml`
- Test: `tests/unit/{rooms,content}.test.ts`、`tests/e2e/captains-room.spec.ts`（新）

**Interfaces:**
- Consumes: `kit.openSea()`、`Outside.ready`
- Produces: `buildCaptainsRoom(now: Outside): Room`，热点 `fore:helm`、`fore:chart`、`fore:log`、`fore:chair`、`fore:ahead`、`fore:door`

**画面：** 黄昏的蓝。X 2.2，Z 2.0，H 2.3，半在地下。北、东、西三面从 0.9 到 2.0 全是窗，细窗框；南墙是门。四条墙脚都有防滑栏。

- **海**：直接用岸边那片 `openSea()`，不加方向参数。水在世界里一直往南流，站在船尾往南看是退走，站在船头往北看就是迎面来。测试守住这一点。
- 北：正中是舵，舵前是海 `fore:ahead`；东：海图桌，上面是海图和日志；西：窗，红灯在窗框上；绿灯在东面窗框上；南：门，门边一把固定在地上的椅子。
- 没有机器人。桌上的灯是访客进来时唯一亮着的灯。

**台词要点：**

| 物品 | 内容 |
|---|---|
| `arrive` | 旁白：里面没有人。灯开着。`logic`：“门是从外面锁的。”`whatif`：“出来的那个人，把钥匙塞进了瓶子。” |
| `ahead` | 旁白：水迎面过来，分到两边去。`balance`：“我说过的。它在动。” |
| `helm` | 旁白：舵柄有一侧磨亮了，你的手放上去，正好盖住那一块。它转得动，松手又自己转回来。 |
| `chart` | 旁白：一条铅笔线从纸边画进来，走到中间就停了。前面没有画错的地方，也没有画对的地方。 |
| `chair` | 旁白：你坐下去，高度正好。`logic`：“很多椅子高度都正好。”`occam`：“这一把，也是。”（不再辩解） |
| `door` | 回走廊 |

- [ ] **Step 1: 写失败的测试**

```ts
// rooms.test.ts
test('船长室北、东、西看得到海和天空，南面看不到', () => { /* 从每个机位往画面中线上方投射线：前三面先碰到海的球面，南面先碰到墙 */ });
test('船长室和岸边是同一片海，水往同一个方向流', () => { /* 两个场景里海的 fragmentShader 完全相同，海的网格都没有旋转；岸边的机位朝南，船长室 0 号机位朝北 */ });
test('没有机器人；日志、舵、椅子都不被挡', () => {});
// content.test.ts：fore:* 除日志外的台词也不说目的地是哪里，不说为什么出航
// captains-room.spec.ts
test('拿着第九把钥匙，从走廊北面走进去，地图上叫船长室', async ({ page }) => {});
test('没拿到就打开 ?place=fore，停在标题页，页面上没有“船长室”', async ({ page }) => {});
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现，把 `fore` 打开**。`corridor:fore` 加 `instead: { hasKey: fore-key } → open`，选项 `enter: fore`。
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test captains-room map a11y`
- [ ] **Step 5: 看图**　四个朝向；和岸边那张并排看海；`measure.mjs fore` ≤16 ms。
- [ ] **Step 6: 提交**　`feat: a chair at the right height`

---

### Task 4: 日志、最后一页、最后一只瓶子

**Files:**
- Create: `src/ui/Voyage.tsx`、`content/bottles/15-rest.yaml`
- Modify: `content/talks/fore.yaml`（`log`）、`content/ui.yaml`、`src/game.ts`、`src/ui/{App.tsx,styles.css}`
- Test: `tests/unit/{content,game}.test.ts`、`tests/e2e/ending.spec.ts`（新）、`tests/e2e/shelf.tsx`

**Interfaces:**
- Consumes: `game.finish()`、`Choice.page`、`content.me`
- Produces: `Panel` 加 `'voyage'`；`choose()` 遇到 `page` 时打开面板，对话留在原处（同 `read`）；`Voyage({ game })`，`data-testid="voyage"`，挂上时记住是不是第一次，然后调用 `game.finish()`。

**日志 `fore:log`：** 旁白念日志，内心声音插话。节点依次是：

| 节点 | 日志写了什么（中文定稿，英文按语气重写） | 插话 |
|---|---|---|
| `start` | 字迹你认得，“口”都没有封上。第一页：“给每间房留了一个看店的。没告诉它们我是谁，只说我是店主。‘船长’听着太认真了。” | `trial`：登记簿上的“店主”，和这一页，是同一只手写的。 |
| `fuel` | “石头不会自己走。试过木头，试过油。最后烧了一段不要紧的记忆，走了三海里。” | `appetite`：我就说不是饭。 |
| `more` | “不要紧的烧完了。今天开始烧要紧的。”下一行：“有几只送到炉口，又抢回来了。舍不得的，从船头扔下去。反正它们会漂到后面。” | `inland`：后面有人在等它们。 |
| `forgot` | “今天想不起来自己叫什么。先不写，明天就想起来了。”往后每一页，开头那一行都空着。 | `snooze`：后来他就在岸边睡着了。我看着他睡的。 |
| `torn` | “是我自己决定走的。没有人赶我。原因写在前一页。”前一页撕掉了，只剩装订线里一条毛边，边上是焦的。 | `logic`：他把原因也烧了。`whatif`：或者烧得最久的，就是这一张。 |
| `last` | 还剩一页。 | 选项“翻到最后一页。”（`page`）；看过后多出“合上日志。”（`needs: ended` → `after`）；“先放着。”（`end`） |
| `after` | 合上以后，手还记得刚才那支笔。 | `balance`：“站稳了。”选项“试着写上目的地。”→ `pen`；“把日志放回去。”（`end`） |
| `pen` | 笔尖划过去，纸是湿的，什么也没留下。 | `occam`：不知道，就是不知道。 |

- 到过结局后再点日志，直接从 `last` 开始。
- 出航的原因整段只在 `torn` 这一个节点里。用户想好以后改这一个节点，别处不用动；别处的台词都不提“原因没写”。
- 说起写日志的人，到 `torn` 为止只说“他”；从 `after` 起说“你”。说破的那一下留给最后一页。

**最后一页（面板）：** 标题“这次航行 / This voyage”，五行，`<dl>`：

| 栏 | 内容 |
|---|---|
| 出发地 | `me.from`；没有就画一道洇开的墨迹，文字“被水泡开了 / Washed out” |
| 出发日期 | `me.date`；没有同上 |
| 燃料 | 想法和记忆 / Thoughts and memories |
| 船长 | 先空着，1.2 秒后 `me.name` 浮现，用时 2 秒，字体字号同标题页的名字。只在第一次；读屏一开始就读得到 |
| 目的地 | 空着；读屏读作“空着 / Left blank” |

**最后一只瓶子** `15-rest.yaml`：`id: rest`，`draft: true`，`needs: { ended: true }`，标题“自我介绍（接着写）/ The rest of the introduction”。正文从“简单说，我是一个”接下去，每一句都用 6.4 或 5.2 里的事实，例如“把《恋人へ》听得最多的人”“以前编曲、很久没弄的人”“正在学 ROS2 的人”；最后一句：“写到一半停下来，又回来接着写的人。”

- [ ] **Step 1: 写失败的测试**

```ts
// content.test.ts
test('日志讲清四件事：岛是船、店主就是船长、为什么忘了、谁决定走的', () => { /* 按节点断言关键词；目的地在全部文字里都没有答案 */ });
test('最后一页之前，日志不说破“他就是你”', () => { /* start 到 torn 的插话不用“你”称呼写日志的人，不含 {name} */ });
test('出航的原因只出现在 torn 一处，换掉它别的台词仍说得通', () => { /* 除 torn 外，fore:* 不含 前一页|原因|reason|page before */ });
test('最后一只瓶子接着第一只写，只用给过的事实', () => { /* 第一只以“我是一个”结尾；rest 的 needs 是 ended；不含年份、城市、学校 */ });
// game.test.ts
test('翻开最后一页：对话停在原处，finish 之后来一只瓶子，合上面板才提示', () => {});
test('读到 torn 就走开，不算结局', () => {});
// ending.spec.ts
test('从旧存档读完日志：名字浮现，关掉面板来了最后一只瓶子', async ({ page }) => {});
test('最后一页开着就刷新：算到过结局，瓶子在，只有一只；没翻到就刷新：不算，日志能重读', async ({ page }) => {});
test('减少动态效果时名字直接在那里；第二次打开也是', async ({ page }) => {});
test('手机竖屏：出发地很长也不溢出，关闭按钮点得到', async ({ page }) => { /* shelf 页面用假内容：只有日期、只有地名（中英各 40 字以上）、都没有 */ });
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现**
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test ending captains-room a11y`
- [ ] **Step 5: 看图**　最后一页中英文各一张，手机竖屏一张。
- [ ] **Step 6: 提交**　`feat: the last page of the log`

---

### Task 5: 结局之后

**Files:**
- Modify: `content/talks/{bookshop,shore}.yaml`、`src/ui/{chart.ts,MapView.tsx,styles.css}`、`content/ui.yaml`
- Test: `tests/unit/{content,chart}.test.ts`、`tests/e2e/{ending,map}.spec.ts`

**Interfaces:**
- Produces: `COAST.wake: string[]`（从南岸往下散开的几条线）；`fixAt(ms: number): { lat: string; lon: string }`

- **登记簿**：`bookshop:ledger` 的 `instead` 最前面加 `ended → signed`：登记那一行照旧；`trial`：翻回第一页，“店主”两个字后面多了一行：{name}。墨还没干。`logic`：“很多人都这样写。”`trial`：“这一次，不是很多人。”
- **尾流**：地图地上一层，从南岸散开三条渐淡的线，出图边为止，不碰“岸边”的名字。
- **坐标**：两层地图都在角上写一行，例如 `南纬 23°14.207′　西经 118°02.551′`。`fixAt` 按真实时间算：岛以 4 节往正北走，和压舱报的一致，走在南太平洋一条没有陆地的水道里（南纬 55° 到 5°，西经 115° 到 122°），到头换一条经线从南边重来。分写到小数点后三位，隔一秒再开就不一样。打开期间不跳动。
- **岸边**：`shore:sea` 加 `ended → moving`：旁白照旧；`balance`：“岛在往前走。/ The island’s going forwards.”；`occam`：“不是潮水。/ It isn’t the tide.”
- 四处都在没到过结局时一点不露。

- [ ] **Step 1: 写失败的测试**

```ts
// chart.test.ts
test('坐标一秒一变，速度是四节，一直在那条水道里', () => {
  /* 相隔 1 小时纬度差 4′±0.01；取一年里 500 个时刻，纬度在 -55 到 -5、经度在 -122 到 -115；相隔 1 秒的两次字符串不同 */
});
test('尾流从南岸开始，不穿过岸边的名字', () => {});
// content.test.ts
test('结局之后，登记簿写着店主的名字，岸边不再说水在往后退；之前都没有', () => {});
// ending.spec.ts
test('到过结局：地图有尾流和坐标，关掉再开坐标不同；重新开始后都没有了', async ({ page }) => {});
```

- [ ] **Step 2: 运行，确认失败**，再实现
- [ ] **Step 3: 运行，确认通过**　`npm test && npx playwright test ending map bookshop`
- [ ] **Step 4: 看图**　地图两层，1280 宽和手机竖屏。
- [ ] **Step 5: 提交**　`feat: the island is somewhere else now`

---

### Task 6: 补齐线索，收拾旧账

**Files:**
- Modify: `content/talks/{shore,anime-room,composition-room,contemplation}.yaml`、`content/bottles/*.yaml`、`src/rooms/{shore,contemplation}.ts`、`src/ui/{Bottles,Letter,Toast,Menu,Place}.tsx`、`src/content/plugin.ts`
- Test: `tests/unit/{content,rooms,shore,validate}.test.ts`、`tests/e2e/{bottles,map}.spec.ts`

**4.6 的线索，对着现有内容查过，缺这几处：**

| 线索 | 补在哪里 |
|---|---|
| 瓶口熏黑 | `soot: true` 写在 `lately`、`loop`、`dust` 三只上，打开时信纸上方一行小字“瓶口有一圈熏黑。/ The neck is scorched.”；沙滩上每三只有一只瓶口是黑的；`shore:bottles` 加一句旁白：有几只的瓶口是黑的 |
| 地下越靠后越暖、发颤、烧纸味 | 现在只有走廊有。靠船尾的两间各加一处：动漫房的坐垫底下是暖的；编曲间的键盘在很轻地颤，空气里有一点纸烧过的味道。靠船头的沉思阁写成凉的 |
| 吊灯自晃 | 沉思阁没有吊灯，只有桌上一支蜡烛：让火苗慢慢偏向一边，再偏回来 |

其余几条（左右舷灯、防滑栏、八个数字的钟、窗外的水、店主的痕迹）已经有了，用一条测试守住。

**旧账，发布前一起清掉：**
- 编曲间梯子“只有你刚踩过的地方是干净的”：从走廊进来的人没踩过。改成“只有中间那一截是干净的”。
- 短文的图片缺了，构建时要提醒，和瓶子一样。
- YAML 写错格式时，报错要写出文件名。
- 键盘关掉角落提示、用方向键转身、在折叠菜单打开的面板里按 Esc：焦点都要留在看得见的东西上。

- [ ] **Step 1: 写失败的测试**

```ts
// rooms.test.ts
test('每间房都有红绿舷灯，都有一样东西自己在晃；calm 时不晃', () => { /* 八间房逐间，比较 t=0 和 t=2 的变换 */ });
// content.test.ts
test('地下靠船尾的两间提到暖、颤或烧纸味，靠船头的两间没有', () => {});
test('至少三只瓶子瓶口熏黑，沙滩那句话说得到它们', () => {});
test('梯子的话，从哪边进来都说得通', () => { /* 不含 你刚|you’ve just */ });
// validate.test.ts（plugin）
test('YAML 语法错误写出是哪个文件', () => {});
// bottles.spec.ts、map.spec.ts：上面三种键盘操作之后，document.activeElement 可见且不是 body
```

- [ ] **Step 2: 运行，确认失败**，再实现
- [ ] **Step 3: 运行，确认通过**　`npm test && npx playwright test bottles map composition-room anime-room contemplation`
- [ ] **Step 4: 提交**　`fix: clues that were missing, and a few loose ends`

---

### Task 7: 准备发布

**Files:**
- Create: `.github/workflows/pages.yml`、`public/favicon.svg`、`public/share.jpg`、`tests/e2e/publish.spec.ts`
- Modify: `index.html`、`vite.config.ts`、`README.md`

- **地址**：`https://alexanderywhdu.github.io/Personal-Homepage/`，写成 `vite.config.ts` 里的常量 `SITE`，构建时由 `transformIndexHtml` 换掉 `index.html` 里的 `%SITE%`。以后换域名只改这一处。
- **`index.html`**：图标；`canonical`；分享预览（`og:title`、`og:description`、`og:type`、`og:url`、`og:image` 用完整地址、宽高和 `alt`，`twitter:card` 为 `summary_large_image`）；`<noscript>` 一句话说明需要 JavaScript，并给出 GitHub 链接。
- **图标**：一座小岛和一盏亮着的灯。**分享图**：1200×630，岸边场景截图加标题和名字。两样都不露出船。
- **工作流** `pages.yml`：推送到 `main` 或手动触发；`permissions: contents: read, pages: write, id-token: write`；`concurrency: pages`。两步：
  - `build`（ubuntu-latest）：`actions/checkout@v7`、`actions/setup-node@v7`（Node 24，npm 缓存）、`npm ci`、`npm test`、`npm run build`、`node scripts/check-size.mjs`、`actions/configure-pages@v6`、`actions/upload-pages-artifact@v5`（`dist`）
  - `deploy`：`actions/deploy-pages@v5`，环境 `github-pages`
  - 浏览器测试要用显卡，不放进工作流，仍在本机跑。

- [ ] **Step 1: 写失败的测试**

```ts
// publish.spec.ts：测试里起一个小的静态服务器，把 dist 放在 /Personal-Homepage/ 下，其他路径一律 404
test('放在子路径下：标题页、一间房、一张图、一首曲子都加载得到，没有 404', async ({ page }) => {});
test('全程只请求自己的域名', async ({ page }) => { /* 走标题页、岸边、唱片店、地图、放一首曲子 */ });
test('分享预览齐全，图片存在，尺寸 1200×630，文字和图都不剧透', async ({ page }) => { /* 标签里没有船、航行、ship、sail、captain */ });
```

- [ ] **Step 2: 运行，确认失败**　`npx playwright test publish`
- [ ] **Step 3: 实现**
- [ ] **Step 4: 在干净的目录里照工作流走一遍**　把分支克隆到临时目录，依次 `npm ci`、`npm test`、`npm run build`、`node scripts/check-size.mjs`，都成功。
- [ ] **Step 5: 量慢网**　限速 4 Mbps、延迟 150 ms、关掉缓存：标题页的字 5 秒内可读；记下标题页、岸边、第一间房各下载多少 MB。超过 5 秒就先查字体和预加载。
- [ ] **Step 6: 提交**　`feat: ready to go online`

---

### Task 8: 走完全程，收尾

**Files:**
- Modify: `tests/e2e/{playthrough,a11y,character}.spec.ts`、`scripts/measure.mjs`、`README.md`、`package.json`（版本 0.5.0）

- [ ] **Step 1: 走完全程的测试加第三段**（中英文各一次，和前两段同时跑）：从八把钥匙的存档开始，走廊 → 动力室 → 最后一瓶 → 船长室 → 日志 → 最后一页 → 最后一只瓶子 → 登记簿 → 地图 → 岸边。没有控制台错误。
- [ ] **Step 2: 只用键盘走一遍第三段**，每一步焦点都看得见；`a11y.spec.ts` 加两间房、最后一页、结局后的地图；`character.spec.ts` 的“菜单一行”加两间房。
- [ ] **Step 3: 性能**　`measure.mjs` 加 `aft`、`fore`，存档加第 9 把钥匙。量 `aft`、`fore`、`corridor`、`shore`、`contemplation`、`items`，一次一个，每帧 ≤16 ms；超出先减阴影和小零件，再减贴图。
- [ ] **Step 4: 说明**　README 写清：出发地和日期写进 `me.yaml`；想好出航的原因后改 `content/talks/fore.yaml` 的 `torn`；`needs`、`before`、`ended`、`soot`、`{name}`；怎么发布、换域名；更新性能表和进度。
- [ ] **Step 5: 全部测试**　`npm test`、`npx tsc --noEmit`、`npm run e2e`
- [ ] **Step 6: 自己走一遍**　中英文各一遍，从醒来到结局不用存档；再用第四期的旧存档和手机尺寸各走一遍后半段。
- [ ] **Step 7: 提交**　`docs: how to publish, and where the reason goes`

结束后请没参与实现的人按 `Review Focus` 复查整条分支，修一轮，再交给用户看。

### 发布（用户看过、同意以后）

1. 用户在 GitHub 仓库的 Settings → Pages 里，把 Source 选成 GitHub Actions。这一步只有仓库主人能做。
2. 合并到 `main` 并推送。从这时起，每次推送 `main` 都会更新网站。
3. 看工作流跑完，打开网址，确认标题页、一间房、一首曲子、分享预览都正常。
4. 用户从国内网络、用自己的手机各打开一次。慢或打不开，再决定要不要另找地方放一份。

## 留给用户的事（都不阻塞开工）

- **出发地和出发日期**：没有就写成被水泡开，以后填上就会显示。
- **为什么出航**：没想好就留悬念。
- **联系方式**：发布前确认一次。现在只有 GitHub；想加邮箱或别的，告诉我要公开哪个。
- **发布会公开的东西**：三篇论文全文、六首曲子、全部瓶子的草稿都能直接看到和下载。仓库现在已经公开，发布后会更容易被人找到。
- 14 只瓶子和 3 篇短文还标着草稿，再加上最后一只；发布前最好过一遍，尤其是第一只和最后一只。
- 缺的图照旧可以随时补：封面、六款游戏的主视觉、展柜。
