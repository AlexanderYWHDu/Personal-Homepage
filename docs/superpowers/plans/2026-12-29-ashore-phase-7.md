# 靠岸 第 7 期（其余六间房、从游戏过来的入口、上线）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 书店、工作室、游戏厅、沉思阁、动漫房、编曲间各有自己的样子；游戏里四个地方能走到靠岸；用户看过、说合并以后上线。

**Architecture:** 沿用第 6 期：构建时把 Preact 渲染成 HTML，浏览器里只有小段脚本。每间房是一个 `Look`，登记在 `LOOKS`。能用 `<details>` 和 CSS 做到的不写脚本，所以抽屉、小鸟、休止打拍子都不加脚本，只有游戏厅多一段。

**Tech Stack:** 不变（TypeScript strict、Vite 8、Preact 11、Vitest、Playwright、axe）。不加依赖。

**Spec:** [2026-12-29-ashore-design.md](../specs/2026-12-29-ashore-design.md)（第 5、8、9 节）。游戏厅有示意图 [arcade.jpg](../specs/ashore/arcade.jpg)，只管版式和气氛。唱片店和放映室的样子用户已经定了，其余六间照那个密度和做法来。

## Global Constraints

- 在分支 `ashore` 上接着做。**不合并、不推送 `main`，直到用户说合并**（推送就会公开）。
- 每条文字都有 `zh` 和 `en`，英文按语气重写。画面里的装饰字（SELECT GAME、NEXT TIME）只用英文。
- 新写的文字不提船、航行、船长室、动力室、钥匙，也不暗示还有别的房间。对话、瓶子、物品的话照原文，不改字。
- 每页脚本 gzip 后 ≤40 KB（现在 12 KB），不含 three；房间页首屏图片 ≤500 KB；其余图片 `loading="lazy"`；限速 4 Mbps 时 2 秒内看得见字。
- 390 到 1920 宽不横向溢出；键盘走得完；WCAG AA；没有 JavaScript 或脚本没下载下来时内容一件不少；“减少动态效果”时不滑、不转、不一句句出。
- 字压在自己的底色上，不直接压在画上。没有封面用 `paperOf` 的颜色；有封面不裁边。
- 作品 1 到 20 件都放得下；一件没有写“还空着”。
- 单元测试不能写死现在有哪些作品、几件、什么字，用自己造的作品（见 `tests/unit/ashore-rooms.test.ts` 的 `record`）。否则用户加一张唱片就发布不了。
- 旧存档照用，游戏首屏 ≤500 KB（现在 178.5 KB）。

## Review Focus

1. 朋友发来 `ashore/arcade/#rewrite`：直接看到那个游戏，不是停在选关画面；编号写错时停在选关画面，不空白。（Task 3）
2. 以后加了没写 `how`、`state` 或链接的项目，或者删了 ROS2 小车：少的那段不留空标题，小车的画不出现。（Task 2）
3. 书名、录像带、论文题目很长，一间房 20 件：书脊换到下一层书架，字不挤出去，每件都点得到。（Task 1、4、5）
4. 曲子放到一半断了、放完了、换了一首：休止跟着停或接着打，不会曲子没了还在打拍子。（Task 6）
5. 瓶子一只都没拆的玩家，菜单里多一个两位数字：英文界面 1280 宽仍是一行，不盖住房间名。（Task 7）

## 已经试过的事

- **菜单**：真实构建里插一项“Ashore”量过。没有未读瓶子时 12 个地方、四个方向、中英文都是一行，最窄剩 18 像素。有 7 只未读时，英文游戏厅东面换成两行；游戏厅西面剩 23、动漫房北面剩 22，两位数字还要再减 8。所以要改短的正好是这三条方位名。
- **标题页**：“靠岸”单独占一行的话，320×568 的手机上会盖住下面的简介。和语言按钮排在同一行，高度不变，各种屏幕都放得下。
- **休止打拍子**：用 Playwright 的假时钟在游戏里放曲子，每 302 毫秒截一张，8 张正好一个来回，动作连贯。拼成 1760×330 的一条，webp 86 KB。CSS 用 `steps(8)` 播，不用脚本。
- **颜色对比度**：六种说话人的亮色（`#7fc9a4 #92bfea #e0ae72 #dba3cd #ff9f85`、正文 `#eef4f4`）在蓝图底 `#1b4468` 上最低 4.89，在游戏框 `#120a26`、电视 `#101418` 上都在 8.9 以上；原来的深色在借书卡 `#ead9ae` 上最低 5.68。都过 AA。书脊有两种纸色只有 3.81，字要粗体 19px 以上。

## 和设计的几处出入

- 沉思阁的短文放进“未回答”那只抽屉，页尾“说到这间房的”就不再重复列短文。
- 游戏厅分两个画面：选关和对话框。上下键只移动光标，回车或点一下才打开；Esc 或“选别的”回到选关。
- 蓝图只有一种蓝底。三种图纸的颜色留给夹子上那排，不然说话人的颜色在牛皮纸上看不清。

## File Structure

| 文件 | 做什么 |
|---|---|
| `src/ashore/{Bookshop,Workshop,Arcade,Contemplation,AnimeRoom,CompositionRoom}.tsx`（新） | 六间房的样子，各导出一个 `Look` |
| `src/ashore/styles/{bookshop,workshop,arcade,contemplation,anime-room,composition-room}.css`（新） | 各自的样式，只管 `[data-room=…]` 里面 |
| `src/ashore/client/arcade.ts`（新） | 选关和对话框两个画面之间切换 |
| `src/ashore/{Room,parts,rooms}.ts(x)`、`client.ts`、`client/picker.ts` | 骨架里多几个口子 |
| `src/ui/{Title,Menu,Contact}.tsx`、`src/stage/stage.ts`、`src/ui/Place.tsx`、`index.html` | 四个入口 |
| `scripts/ashore-pictures.mjs`、`public/ashore/img/rest.webp` | 休止的画面 |
| `content/{ashore,ui}.yaml` | 新文字 |
| `tests/unit/ashore-looks.test.tsx`（新）、`tests/e2e/ashore.spec.ts`、`tests/e2e/entrances.spec.ts`（新） | 测试 |

`tests/e2e/a11y.spec.ts` 已经覆盖八间房中英两版；每个任务都要跑自己那间。

---

### Task 1: 骨架的口子，和书店

**Files:** Create: `src/ashore/Bookshop.tsx`、`styles/bookshop.css`、`tests/unit/ashore-looks.test.tsx`；Modify: `Room.tsx`、`parts.tsx`、`rooms.ts`、`client/picker.ts`、`client.ts`、`content/ashore.yaml`、`tests/e2e/{stress.config,ashore.spec,a11y.spec}.ts`、`tests/unit/ashore-rooms.test.ts`

**Interfaces — Produces:**

```ts
// Room.tsx
export interface Look {
  picker(p: { view: View; works: Work[] }): VNode;
  detail(p: { view: View; work: Work }): VNode;
  after?: true;                                                   // 已有
  sort?(works: Work[]): Work[];                                   // 挑选和细看共用的次序
  beside?(p: { view: View; room: RoomInfo }): VNode | null;       // 作品下面、页尾上面
  tracks?(p: { view: View; tracks: Track[] }): VNode;             // 代替朴素的曲目单
}
// parts.tsx — 从 About 里拆出来，About 改用它
export function Facts(p: { view: View; work: Work }): VNode;      // h2、作者年份、note、外链；不含摘要和对话
// rooms.ts — RoomInfo 多一项；related 不再含短文
thoughts: Article[];                                              // 只有沉思阁有，次序同文章列表
// client/picker.ts
export function startPicker(root: HTMLElement, onChange?: (id: string) => void, onOpen?: (id: string) => void): void;
// onOpen：点击、回车、带着认识的 #编号 进来时调用，在移动焦点之前；方向键不算。
// 给了 onOpen 的页（只有游戏厅）：网址只在打开时才跟着变，焦点不在选关里时左右键不起作用。其余七间和现在一样。
```

`startPicker` 的次序改成按 `[data-pick]` 在页面里的先后，不再按 `[data-work]`。

- [ ] **Step 1: 写会失败的单元测试**（`ashore-looks.test.tsx`，造作品 `book(id, more)`，渲染 `RoomPage`）

```ts
test('书店：每本一根书脊，写着书名；没有封面用纸色', …)               // data-pick 数 = 作品数；style 里有 paperOf 的 paper
test('借书卡：借书人是说话的人，旁白占满一行，没有编出来的日期', …)     // <th scope="col">借书人/留言；narr 行 colspan=2；除了出版年没有别的四位数字
test('短文只在沉思阁的 thoughts 里，不在 related 里', …)              // 改 ashore-rooms.test.ts 里原来那条
```

- [ ] **Step 2: 写会失败的端到端测试**

```ts
test('书店：点书脊，书抽出来，右页是借书卡；左右键一本一本换', …)
test('书店 20 本、书名很长：换到下一层书架，每本都点得到，390 和 1280 都不溢出', …)     // 5194
```

  `stress.config.ts`：书、游戏、项目、论文、动画各加到 20 件，各有一件长名字、一件 390×900 的封面、一件宽封面、一件没有外链也没有作者；项目里一件没有 `how`、一件没有 `state`。原来清空动漫房，改成**清空编曲间的曲子**，“还空着”那条测试跟着改。a11y“东西多的时候”那组加上这五间。
- [ ] **Step 3: 运行，确认失败** — `npx vitest run tests/unit/ashore-looks.test.tsx tests/unit/ashore-rooms.test.ts`，Expected: FAIL，书脊和借书卡找不到
- [ ] **Step 4: 实现。**
  - 书架：`ul` 用 `flex-wrap`，每层固定高 250px（手机 200px），木板用 `repeating-linear-gradient` 画在底下，所以几层都行。书脊 `writing-mode: vertical-rl`，宽 40–58px、高 74%–94%，按编号算出来，每次一样。书名粗体 19px，放不下用省略号。选中的那本往上抽 16px，亮一点。
  - 摊开的书：左页封面，右页 `Facts` 和一张借书卡（`table`，底色 `#ead9ae`）。960px 以下左页叠到上面。

| 键 | zh | en |
|---|---|---|
| `card` | 借书卡 | Library card |
| `borrower` / `remark` | 借书人 / 留言 | Borrower / Remarks |

- [ ] **Step 5: 通过并看图** — 1280、820、390、20 本各看一张；`npx playwright test ashore a11y -g "书店|bookshop|还空着"` PASS
- [ ] **Step 6: Commit** — `feat: the bookshop, with a card in the back of every book`

### Task 2: 工作室

**Files:** Create: `src/ashore/Workshop.tsx`、`styles/workshop.css`；Modify: `Room.tsx`、`client.ts`、`content/ashore.yaml`、测试两份

**Interfaces — Consumes:** `Look`、`Facts`、`paperOf`、`Passage`。
**Produces:** `rooms.ts` 的 `parts(site: Site, w: Work): { name: 'start' | 'how' | 'state'; lines: Line[] }[]`，没写的不在里面；`passages` 改成从它取 `lines`，结果不变。

- [ ] **Step 1: 写会失败的测试**

```ts
// 单元
test('蓝图分三段：是什么、怎么做、做到哪一步；没写的那段连标题都没有', …)
test('小车的画只跟着 learning-ros2；没有这个项目就没有画', …)
// 端到端
test('工作室：夹子上换一张，蓝图跟着换；链接在图名栏里', …)
test('工作室 20 张图纸，390 和 1280 都不溢出', …)                       // 5194
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现。** 一根横杆，图纸用夹子夹着往下垂，露出图名，纸色用 `paperOf`；放不下就换行。蓝图底色 `#1b4468`，细格子线，说话人用亮色（选择器和放映室一样，把 `--mind` 等五个变量换掉）。三段是 `h3` 加对话。图名栏在右下角，用一圈细线框住：项目名、`note`、外链。小车画 `item-ros-car.webp` 放在图名栏上面，`lazy`，`alt` 用物品的名字。

| 键 | zh | en |
|---|---|---|
| `part-start` | 是什么 | What it is |
| `part-how` | 怎么做 | How it works |
| `part-state` | 做到哪一步 | How far it’s got |

- [ ] **Step 4: 通过并看图，提交** — `feat: the workshop, one blueprint at a time`

### Task 3: 游戏厅

**Files:** Create: `src/ashore/Arcade.tsx`、`client/arcade.ts`、`styles/arcade.css`；Modify: `Room.tsx`、`client.ts`、`content/ashore.yaml`、测试

**Interfaces — Consumes:** `startPicker` 的 `onOpen`；`startSubtitles` 的标记（`data-screen`、`data-now`、`data-next`、`data-script`），不改它。
**Produces:** `startArcade(main: HTMLElement): { open(): void }`。`main` 上的类 `inside` 表示在对话框画面；没有脚本时没有这个类，两个画面都摊开。

- [ ] **Step 1: 写会失败的测试**

```ts
// 单元
test('先“读的”后“打的”，各自先墙上后其余；编号从 1 连着排；空的一组没有标题', …)      // sort
// 端到端
test('选关：上下键只移光标，网址不变；回车打开，网址带上编号，刷新还在；Esc 回来，焦点还在那一行', …)
test('点一下直接打开；“选别的”回到选关，网址里的编号去掉', …)
test('#rewrite 直接看到那个游戏；#写错了 停在选关，没有报错', …)
test('对话一句一句出，点框、空格、回车都行；“全部”点开是全文；换一个游戏从第一句开始', …)
test('没有 JavaScript、脚本没下载下来、减少动态效果：对话都摊开', …)
test('游戏厅 20 个，390 和 1280 都不溢出', …)                           // 5194
```

  现有的手机测试“点了一件，细看滚进屏幕”用的就是游戏厅，要仍然通过。
- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现。**
  - 选关照示意图：SELECT GAME（`lang="en"`、`aria-hidden`，粉色发光）；每行是 编号、名字、作者、年份、一句话，三种颜色轮换（`#ffe066 #5cf2ff #ff8ad8`），底色 `#170d2b`；选中的一行青底深字。字体 `ui-monospace, Consolas, monospace`，中文照旧。手机上一行折成两行：编号和名字，下面是一句话。
  - 右下角的按键提示只在有键盘的设备上显示（`@media (hover: hover)`）。
  - 对话框画面：上面封面和 `Facts`，下面一个青边的框，左上角说话人，右下角“下一句”，右上角“全部”（就是 `data-script` 的 `summary`）。对话只用页面的语言。
  - 打开时先加 `inside`，再由 picker 把焦点交给标题；Esc 只在 `inside` 时管用。

| 键 | zh | en |
|---|---|---|
| `toRead` / `toPlay` | 读的 / 打的 | For reading / For hitting |
| `keysPick` / `keysOpen` | 选一个 / 打开 | Choose / Open |
| `backToList` | 选别的 | Pick another |
| `everything` | 全部 | Show it all |

- [ ] **Step 4: 通过并看图，提交** — `feat: the arcade, select a game`

### Task 4: 沉思阁

**Files:** Create: `src/ashore/Contemplation.tsx`、`styles/contemplation.css`；Modify: `Room.tsx`、`client.ts`、`content/ashore.yaml`、测试

**Interfaces — Consumes:** `RoomInfo.thoughts`、`Look.beside`、`Facts`。抽屉名用 `ui.yaml` 现成的 `contemplation:answered`、`:unanswered`、`:unasked`。

- [ ] **Step 1: 写会失败的测试**

```ts
// 单元
test('三只抽屉：“未回答”里是全部短文，“已回答”是空的，“不该问”只有一句话', …)     // 造 0 篇、1 篇、20 篇
test('一篇短文也没有时，“未回答”写“还空着”', …)
// 端到端
test('沉思阁：点墙上的论文看摘要和对话，“读全文”到那篇文章', …)
test('抽屉用鼠标和键盘都拉得开，短文点得进去；没有 JavaScript 也一样', …)
test('页面里没有提到钥匙', …)                                          // 含抽屉打开之后
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现。** 墙上：论文装在画框里挂一排，纸色 `#ece4cc`，题目粗体，选中的那幅有一圈灯光；放不下换行。细看是朴素版那张纸，加摘要。抽屉是三个 `<details>`，排成一个木柜：`summary` 是抽屉面板（拉手、标签），打开时面板往前伸一点，里面的纸条露出来。“不该问”打开时面板晃两下、不伸出来，下面出那句话；减少动态效果时不晃。

| 键 | zh | en |
|---|---|---|
| `answeredEmpty` | 空的。 | Empty. |
| `stuck` | 这只要到岛上才打得开。 | This one only opens on the island. |

- [ ] **Step 4: 通过并看图，提交** — `feat: the contemplation room, and its three drawers`

### Task 5: 动漫房

**Files:** Create: `src/ashore/AnimeRoom.tsx`、`styles/anime-room.css`；Modify: `Room.tsx`、`client.ts`、`content/ashore.yaml`、测试

- [ ] **Step 1: 写会失败的测试**

```ts
// 单元
test('小鸟在电视旁边，点开是她在道具栏里的那句话；没有这件物品就没有她', …)       // 拿掉 kotori 再渲染
// 端到端
test('动漫房：换一盘带子，电视上换片名和对话', …)
test('小鸟用鼠标和键盘都点得开；没有 JavaScript 也一样', …)
test('动漫房 20 盘带子、长片名、宽封面和高封面，都不溢出、不裁封面', …)            // 5194
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现。** 录像带横着叠成一摞，侧标是米色纸条，斜体片名，歪一两度（按编号算）；选中的那盘伸出来一截。电视是一个圆角的框，屏幕 `#101418`：封面或片名、作者年份，下面 NEXT TIME（装饰，`aria-hidden`）和 `下集预告` 标题，对话是旁白。换带子时屏幕闪一下雪花，200 毫秒；减少动态效果时没有。小鸟是 `<details>`，`summary` 是 `item-kotori.webp` 加名字，话在旁边的气泡里。

  `nextTime`：下集预告 / Next time
- [ ] **Step 4: 通过并看图，提交** — `feat: the anime room, and who sits by the television`

### Task 6: 编曲间

**Files:** Create: `src/ashore/CompositionRoom.tsx`、`styles/composition-room.css`、`public/ashore/img/rest.webp`；Modify: `scripts/ashore-pictures.mjs`、`Room.tsx`、`client.ts`、`tests/unit/ashore-pictures.test.ts`、`tests/e2e/ashore.spec.ts`

- [ ] **Step 1: 写会失败的测试**

```ts
// 单元
test('休止的画面在，8 格，不超过 120 KB', …)                               // 读 webp 头里的宽高：1760×330
// 端到端
test('放曲子时休止打拍子，暂停、放完、断了都停下', …)                       // 看 animation-play-state / animation-name；断了用 route.abort
test('减少动态效果：放曲子时它不动', …)
test('一首曲子都没有：窗口写“还空着”，休止还在睡', …)                       // 5194
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 拍画面。** 脚本加一类 `rest`：视口 2060×900，**不要** `reducedMotion`；`page.clock.install()` 后进编曲间，点电脑、放第一首、关窗口，`pauseAt(8000)`，每次 `runFor(302)` 截一张，共 8 张；从每张里取左边 58.5%、上边 38%、宽为画面高的 40%、高 60% 的一块，拼成 1760×330。`node scripts/ashore-pictures.mjs rest`，Expected: 约 86 KB
- [ ] **Step 4: 实现。** 左边是旧电脑的窗口：标题栏写 `ui.yaml` 的 `tracks`，里面就是现有的 `Tracks`，不改它的脚本。右边一幅画框，里面是休止，`background-size: 800% 100%`，平时停在第一格；`main:has(.playing)` 时 `animation: beat 2.416s steps(8) infinite`。手机上它在窗口下面。`role="img"`，名字用看店机器人的名字。
- [ ] **Step 5: 通过并看图，提交** — `feat: the composition room, and Rest keeping time`

### Task 7: 从游戏过来

**Files:** Modify: `src/ui/{Title,Menu,Contact,Place,App}.tsx`、`src/ui/styles.css`、`src/stage/stage.ts`、`index.html`、`content/ui.yaml`；Create: `tests/e2e/entrances.spec.ts`

**Interfaces — Consumes:** `pathOf`（`src/ashore/routes.ts`，只引类型，进游戏不到 0.3 KB）。
**Produces:** `Stage.onLost(fn: () => void)`：图形上下文丢了 4 秒还没恢复时调用一次。`NoWebgl` 多一个 `lost?: boolean`。

- [ ] **Step 1: 写会失败的测试**

```ts
test('标题页：“靠岸”在当前标签页打开，跟着语言；玩过、没玩过都有', …)              // zh → ashore/，en → ashore/en/
test('菜单：八间房各去自己那一页，岸边、走廊、动力室、船长室、地图去首页，都开新标签页', …)
test('英文、1280 宽、12 只未读：八间房四个方向菜单都是一行，和房间名至少隔 8 像素', …)
test('画不出 3D：“靠岸”在联系方式上面，点得过去', …)
test('玩到一半图形上下文丢了又没回来：4 秒后出现“靠岸”和“再试一次”；自己恢复了就什么也不出', …)   // WEBGL_lose_context
test.describe('没有 JavaScript', …)                                    // noscript 里中英两个链接，都打得开
```

  `opening.spec.ts` 里“各种屏幕上都放得下”那条加上玩过的存档和 320×568。
- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现。**
  - 标题页：`<a class="quiet">`，和语言按钮排在同一行。
  - 菜单：放在“联系方式”前面，`target="_blank" rel="noopener"`。哪些地方有自己的页，条件和 `rooms()` 一样：`open && key`。
  - 三条英文方位名改短，中文不动：

| `ui.yaml` | 现在 | 改成 |
|---|---|---|
| `arcade.east` | East · the wall for hitting things | East · for hitting |
| `arcade.west` | West · the wall for reading | West · for reading |
| `anime-room.north` | North · television and sofa | North · TV and sofa |

  - 上下文丢失：`webglcontextlost` 时开始计时，`webglcontextrestored` 时取消。`NoWebgl` 在 `lost` 时换成下面那句，多一个“再试一次”（`retry`，刷新页面；存档本来就随时在写）。

| `ui.yaml` 键 | zh | en |
|---|---|---|
| `ashore` | 靠岸 | Ashore |
| `ashoreTitle` | 靠岸：不玩也能逛 | Ashore: the same rooms, no game |
| `ashoreNoGl` | 去靠岸看，那边不用 3D | Go ashore instead. It needs no 3D |
| `lostGl` | 画面断了，没有自己接上。 | The picture dropped out and hasn’t come back. |

  `index.html` 的 `noscript` 加一行：不用 JavaScript 也能看：靠岸 / Ashore works without it（两个相对链接 `./ashore/`、`./ashore/en/`）。
- [ ] **Step 4: 通过，提交** — `npx playwright test entrances opening map place a11y` PASS；`feat: ways ashore from the game`

### Task 8: 通查，给用户看

- [ ] **Step 1: 补上第 6 期留下的两处，先写测试**
  - 机器人的开场对话里没有它自己说的话：构建报 `talks/<地点>.yaml: keeper 的 start 里要有一句 <机器人> 说的话`，不再是读不到 `zh`。
  - `content/posts/` 里扩展名不是 `.md` 的（`.markdown`、`.MD`、`.md.txt`）：构建报错并说改成什么。`README.txt` 除外。
- [ ] **Step 2: 通关测试的时限** `playthrough.spec.ts` 那两条单独跑要 42 秒，限 60 秒，机器忙时会超。改成 100 秒，不减内容。
- [ ] **Step 3: 重拍** — `npm run build`，`node scripts/ashore-pictures.mjs home`（房间没变，不重拍）；看一眼首页预览图。
- [ ] **Step 4: README** — 第 7 期的说明；重拍画面多了 `rest`；删掉“还没有入口”“其余六间先用统一版式”。
- [ ] **Step 5: 全部跑一遍** — `npm test`、`npx tsc --noEmit` 同时跑；`npm run build && node scripts/check-size.mjs`；`npx playwright test`。Expected: 全过；游戏首屏比 178.5 KB 多不到 2 KB；靠岸脚本 ≤40 KB；六间房首屏图片 ≤500 KB。再在临时副本里试五种平常改动（加一本书、删一个游戏、去掉所有 `draft`、加一篇文章、删掉一首曲子），`npm test` 都要过。
- [ ] **Step 6: 自己走一遍** — 八间房，中英各一遍；只用键盘一遍；390 宽一遍；从游戏四个入口各进来一次。
- [ ] **Step 7: Commit** — `docs: ashore, all eight rooms`；然后整条分支请一个没看过的审查者，修一轮。
- [ ] **Step 8: 给用户看** — `http://localhost:5190/ashore/`，附六间房的截图。**停在这里，等用户说合并。**

### Task 9: 上线（用户说合并以后）

- [ ] **Step 1:** `git switch main && git merge --no-ff ashore`，在合并结果上跑 `npm test` 和 `npm run build`，推送。
- [ ] **Step 2:** 看 GitHub Actions 这一次的结果；成功后打开线上的 `ashore/`、`ashore/en/`、一间房、一篇文章、从标题页点过去，各看一次，没有 404。
- [ ] **Step 3:** 告诉用户网址，以及草稿页会显示但不让搜索引擎收录。

## 要用户给的（都不挡着做）

封面；瓶子的日期和草稿的修改；第一篇文章；BSI 里能公开的一两句；在自己的手机上试一次。
