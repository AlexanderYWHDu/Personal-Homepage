# 离岸 第三期（漂流瓶、展柜、人物页和工作室）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 地上四间房全部开放，访客一进来就知道这是 Alexander Du 的地方，并能捡漂流瓶、翻展柜、看人物页、带走一辆可以旋转的小车。

**Architecture:** 先扩充内容格式和存档，再加一层很薄的规则：进度一变，就算出新漂来的瓶子，排进提示队列。画面里点到任何东西都走 `game.touch()`，由它决定是说话、开面板还是进门。工作室沿用前三间房的做法；小车只写一份模型，房间和道具栏共用。

**Tech Stack:** 与前两期相同（TypeScript strict、Vite 8、Three.js 0.188、Preact + signals、yaml、zod、Vitest、Playwright），不加依赖。

**Spec:** `docs/superpowers/specs/2026-12-28-offshore-design.md`（版本 2）

## Global Constraints

- 原创作品：机器人、台词、界面、版式全部原创。“内陆帝国”只用名字。小车按 MentorPi 的外形做，不画商标。
- 每条文字都有 `zh` 和 `en`，英文按语气重写。漂流瓶正文可以只有一种语言。
- 没有鉴定、战斗、失败、经验值；技能数值 1～5，只展示。
- 名字写 `Alexander Du`，中英文一样。台词里不点破主角就是他，机器人只叫他“店主”。
- 动力室之前只给暗示：任何台词和瓶子都不解释岛在航行、店主是谁、瓶子会被烧。
- 用户的经历只写设计文档 6.4 和 5.2 列出的事实；其余只写心情和问题，不写事件。
- BSI 只写实验室公开的内容。本机资料里的数据、流程、同事姓名不进内容、代码和提交记录。
- 邮箱等个人信息不写进仓库，除非用户给出并同意。
- 字体和脚本全部自带，运行时不请求任何第三方域名；外链只在点击后打开。
- 每帧不超过 16 毫秒（用户现在的电脑）；首屏资源 gzip 后不超过 500 KB；房间按需加载。
- 全程键盘可玩；对比度达到 WCAG AA；`prefers-reduced-motion` 时画面静止。
- 每间房：四个朝向、重点墙、展柜、机器人、门、至少 3 件普通物品、至少 2 处线索；西墙红灯，东墙绿灯。

## Review Focus

1. 带着旧存档回来（已有几把钥匙）：该有的瓶子一次补齐、标为未读，不连着弹一串提示。（Task 2）
2. 一个动作同时带来钥匙、物品和瓶子：先看完钥匙弹窗，提示再一条一条出来，不盖住弹窗，也不抢焦点。（Task 2、Task 4）
3. 展柜里 0 件、1 件或 40 件，图片横竖不一：都不变形；在展柜里按左右键，后面的房间不跟着转。（Task 6）
4. 瓶子只写了一种语言、没有日期、正文很长：两种界面语言下都读得到，手机上能滚到底。（Task 1、Task 4）
5. 用户删掉或改名一个瓶子文件后，访客带旧存档回来：不报错，未读数对得上。（Task 2）

## 文件结构

| 路径 | 职责 |
|---|---|
| `content/me.yaml`、`content/stats.yaml`（新） | 名字；四项属性的数值 |
| `content/bottles/*.yaml`、`content/shelves/<地点>.yaml`、`content/items.yaml`（新） | 漂流瓶、展柜、物品 |
| `content/talks/workshop.yaml`、`content/works/project-*.yaml`（新） | 工作室的对话和三个项目 |
| `src/content/{types,validate,plugin}.ts` | 新格式、校验、缺图和草稿提醒 |
| `src/state/progress.ts`、`src/state/save.ts` | 新条件、物品、瓶子存档 |
| `src/state/bottles.ts`（新） | 哪些瓶子该漂来、未读数、沙滩上画几只 |
| `src/game.ts` | `touch`、提示队列、新面板 |
| `src/ui/{Character,Bottles,Toast,Collection}.tsx`（新） | 人物页、漂流瓶、角落提示、展柜（取代 `Browse.tsx`） |
| `src/ui/KeyModel.tsx` → `Model.tsx`、`src/stage/keyview.ts` → `modelview.ts` | 钥匙和物品共用的小画 |
| `src/rooms/model.ts`（新） | 单件模型的布景、灯和镜头，从 `key.ts` 移出 |
| `src/rooms/{car,workshop,draft}.ts`（新） | 小车、工作室、草稿 |
| `src/rooms/shore.ts` | 沙滩、瓶子、能点的房子、前头的凸起 |

---

### Task 1: 内容格式

**Files:**
- Create: `content/me.yaml`、`content/stats.yaml`、`content/items.yaml`（`[]`）、`content/bottles/01-introduction.yaml`、`public/shelves/README.txt`、`public/bottles/README.txt`
- Modify: `src/content/{types,validate,plugin}.ts`、`src/state/progress.ts`、`src/rooms/{covers,index}.ts`、`src/ui/{Browse,names}.tsx/.ts`、`content/skills.yaml`
- Test: `tests/unit/{validate,progress,content}.test.ts`、`tests/unit/fixture.ts`

**Interfaces:**
- Produces:

```ts
export interface Bottle { id: string; draft?: true; needs?: Needs; title: Text; date?: string; body: Partial<Text>; image?: string }
export interface Item { id: string; place: string; name: Text; memory: Text }          // 看过对话 `${place}:${id}` 就算想起来
export interface ShelfEntry { name: Text; image?: string }
export interface Needs { /* 原有 */ wall?: string; hasItem?: string }                 // wall：这间房的重点藏品全看过
export interface Choice { /* 原有 */ bottles?: true }                                  // 与 go/end/links/map/turn 六选一
export interface Work { /* 原有 */ by?: Text }                                         // 只有 project 可以不写
export interface Content { /* 原有 */ me: { name: string }; stats: Record<Stat, number>; bottles: Bottle[]; items: Item[];
  shelves: Record<string, ShelfEntry[]> }                                              // 键是 `${place}:${browse}`
export const wallSeen: (c: Content, p: Progress, placeId: string) => boolean;          // progress.ts；没有重点藏品时为 false
export const itemsHeld: (c: Content, p: Progress) => Item[];                           // progress.ts；按 items.yaml 的顺序
```

- [ ] **Step 1: 写失败的测试**　`fixture.ts` 加：`me.yaml: { name: 'N' }`；`stats.yaml: { mind: 5, spirit: 4, body: 3, hands: 3 }`；`items.yaml: [{ id: 'x', place: 'shop', name, memory }]`；`shelves/shop.yaml: { x: [{ name }] }`；店铺加 `browse: 'x'`；三只瓶子 `bottles/1.yaml`（`first`，无条件）、`2.yaml`（`second`，`needs: { hasKey: 'shop-key' }`）、`3.yaml`（`third`，`needs: { hasItem: 'x' }`，正文只有 `zh`）。技能值 7 改为 4。

```ts
// validate.test.ts
test('瓶子按文件名排', () => expect(content().bottles.map((b) => b.id)).toEqual(['first', 'second', 'third']));
test('瓶子正文可以只写一种语言，一种都没有就报错', () => {
  expect(errs(() => {})).toBe('');
  expect(errs(f => { f['bottles/1.yaml'].body = {}; })).toMatch(/bottles\/1\.yaml.*body.*至少写一种语言/);
});
test('瓶子编号不能重复，条件里的东西要存在', () => {
  expect(errs(f => { f['bottles/2.yaml'].id = 'first'; })).toMatch(/bottles\/2\.yaml.*重复 first/);
  expect(errs(f => { f['bottles/3.yaml'].needs = { hasItem: 'nope' }; })).toMatch(/物品不存在 nope/);
  expect(errs(f => { f['bottles/3.yaml'].needs = { wall: 'attic' }; })).toMatch(/地点不存在 attic/);
});
test('草稿只提醒', () => { const f = files(); f['bottles/1.yaml'].draft = true; expect(validate(f).warnings.join()).toContain('bottles/1.yaml: 还是草稿'); });
test('物品要有同名的对话', () => expect(errs(f => { f['items.yaml'][0].id = 'nope'; })).toMatch(/items\.yaml.*对话不存在 shop:nope/));
test('展柜要对得上地点和翻找处', () => {
  expect(content().shelves['shop:x']).toHaveLength(1);
  expect(errs(f => { f['shelves/attic.yaml'] = { x: [] }; })).toMatch(/shelves\/attic\.yaml.*地点不存在 attic/);
  expect(errs(f => { f['shelves/shop.yaml'] = { y: [] }; })).toMatch(/shelves\/shop\.yaml.*没有叫 y 的展柜/);
});
test('没写展柜文件，展柜是空的', () => { const f = files(); delete f['shelves/shop.yaml']; expect(validate(f).content!.shelves['shop:x']).toEqual([]); });
test('技能和属性最高 5', () => {
  expect(errs(f => { f['skills.yaml'][0].value = 6; })).toMatch(/skills\.yaml/); expect(errs(f => { f['stats.yaml'].mind = 6; })).toMatch(/stats\.yaml.*mind/);
});
test('项目可以不写作者，别的作品不行', () => {
  expect(errs(f => { delete f['works/a.yaml'].by; })).toMatch(/works\/a\.yaml.*by/);
  expect(errs(f => { delete f['works/a.yaml'].by; f['works/a.yaml'].kind = 'project'; })).toBe('');
});
test('选项可以打开漂流瓶', () => expect(errs(f => { f['talks/shore.yaml'].intro.start.choices.push({ zh: '看', en: 'Look', bottles: true }); })).toBe(''));
// progress.test.ts
test('看完一面墙、想起一件物品', () => {
  expect(meets(c, fresh(), { wall: 'shop' })).toBe(false); expect(meets(c, see('work:a'), { wall: 'shop' })).toBe(true);
  expect(meets(c, see('shore:sea'), { wall: 'shore' })).toBe(false);                                 // 没有重点藏品
  expect(meets(c, fresh(), { hasItem: 'x' })).toBe(false); expect(meets(c, see('shop:x'), { hasItem: 'x' })).toBe(true);
  expect(itemsHeld(c, see('shop:x')).map((o) => o.id)).toEqual(['x']);
});
// content.test.ts：删掉“平衡感数值最低”，换成
test('数值是本人给的', () => {
  expect(c.stats).toEqual({ mind: 5, spirit: 4, body: 3, hands: 3 });
  expect(Object.fromEntries(c.skills.map((s) => [s.id, s.value]))).toEqual({
    logic: 5, grain: 5, occam: 4, picky: 4, teardown: 4, unsaid: 3, inland: 5, trial: 5, nostalgia: 3, insomnia: 4, whatif: 3, solitude: 5,
    balance: 3, appetite: 4, snooze: 2, pulse: 5, walk: 2, throat: 3, itchy: 4, detour: 3, heckler: 4, later: 2, tidy: 5, shutter: 3 });
});
test('名字从一开始就写', () => expect(c.me.name).toBe('Alexander Du'));
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/validate.test.ts tests/unit/progress.test.ts tests/unit/content.test.ts`
- [ ] **Step 3: 实现**　`plugin.ts` 按 `public/covers`、`public/shelves`、`public/bottles` 分别检查图片，找不到就提醒并删掉 `image`；三个目录都加进开发时的监听。没有 `by` 时，占位封面不画作者，`rooms/index.ts` 收集字形时跳过。`skills.yaml` 顶部“占位数值”的注释删掉。`01-introduction.yaml` 先写一句占位正文并标草稿，Task 4 写全。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run build`，构建输出里能看到草稿提醒。
- [ ] **Step 5: 提交**　`feat: content for bottles, shelves, items and the owner's own numbers`

---

### Task 2: 瓶子什么时候漂来，点一下会发生什么

**Files:**
- Create: `src/state/bottles.ts`、`tests/unit/bottles.test.ts`
- Modify: `src/state/{progress,save}.ts`、`src/game.ts`、`src/ui/Place.tsx`
- Test: `tests/unit/{save,game}.test.ts`

**Interfaces:**
- Consumes: Task 1 的类型、`meets`、`itemsHeld`
- Produces:

```ts
export interface Progress { /* 原有 */ bottles: string[]; read: string[] }             // 收到的先后；读过的
// bottles.ts
export function receive(c: Content, p: Progress): { progress: Progress; fresh: string[] };   // 条件满足又没收到的，按文件顺序接在后面
export const readBottle: (p: Progress, id: string) => Progress;                          // 没收到的不算
export const unread: (p: Progress) => number;
export const onSand: (p: Progress, max?: number) => boolean[];                           // 默认最多 6 只；true = 没读过，排在前面
// game.ts
export type Panel = 'items' | 'contact' | 'collection' | 'restart' | 'key' | 'bottles' | 'character';
export interface Notice { kind: 'bottle' | 'item'; id: string }
export interface Game { /* 原有 */
  notices: Signal<Notice[]>;                 // 队首是正在显示的
  bottle: Signal<string | null>;             // 漂流瓶面板里翻开的那只；null = 列表
  chosen: Signal<string | null>;             // 道具栏里选中的钥匙或物品
  touch(talk: string): void; openBottles(id?: string): void; openNotice(): void; dropNotice(): void;
}
```

`touch(talk)` 依次判断：

| 点到的 | 结果 |
|---|---|
| `place:<地点>` | `enter(地点)` |
| `<当前地点>:<browse>` | 没看过就先开始那段话，再打开 `collection` |
| `shore:bottles` | 没看过就先开始那段话，再 `openBottles()` |
| 正在说的那段话 | `next()` |
| 其他 | `open(talk)` |

- [ ] **Step 1: 写失败的测试**

```ts
// bottles.test.ts，see = markSeen 的连用
test('没有条件的一开始就在，其余等条件', () => {
  const a = receive(c, fresh()); expect(a.fresh).toEqual(['first']); expect(receive(c, a.progress).fresh).toEqual([]);
  expect(receive(c, takeKey(a.progress, 'shop-key')).progress.bottles).toEqual(['first', 'second']);
});
test('同时该来的一次收齐', () => expect(receive(c, takeKey(see('shop:x'), 'shop-key')).fresh).toEqual(['first', 'second', 'third']));
test('没收到的瓶子读不了；读过的不再算未读', () => {
  const p = receive(c, fresh()).progress;
  expect(readBottle(p, 'second')).toEqual(p); expect(unread(p)).toBe(1); expect(unread(readBottle(p, 'first'))).toBe(0);
});
test('沙滩上最多六只，没读过的先摆', () => {
  const p = { ...fresh(), bottles: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], read: ['a', 'b', 'c'] };
  expect(onSand(p)).toEqual([true, true, true, true, true, false]);
  expect(onSand({ ...p, read: p.bottles })).toEqual(Array(6).fill(false));
});
// save.test.ts
test('旧存档没有瓶子字段，照样能读', () => expect(loadProgress(c, mem('{"v":1,"started":true,"seen":[],"keys":["shop-key"]}'))).toMatchObject({ keys: ['shop-key'], bottles: [], read: [] }));
test('删掉的瓶子不留在存档里，也不算未读', () => {
  const p = loadProgress(c, mem(JSON.stringify({ ...fresh(), bottles: ['gone', 'first'], read: ['gone'] })));
  expect(p.bottles).toEqual(['first']); expect(p.read).toEqual([]); expect(unread(p)).toBe(1);
});
// game.test.ts
test('旧进度该有的瓶子一次补齐，不弹提示', () => {
  storage.setItem('offshore.v1', JSON.stringify({ v: 1, started: true, seen: ['shop:x'], keys: ['shop-key'] })); g = make();
  expect(g.progress.value.bottles).toEqual(['first', 'second', 'third']); expect(g.notices.value).toEqual([]);
});
test('重新开始后，沙滩上又是最初那几只', () => { takeTheKey(); g.restart(); expect(g.progress.value.bottles).toEqual(['first']); expect(g.notices.value).toEqual([]); });
test('拿到钥匙，瓶子排在弹窗后面', () => { takeTheKey(); expect(g.panel.value).toBe('key'); expect(g.notices.value).toEqual([{ kind: 'bottle', id: 'second' }]); });
test('看过一件物品：先说想起了它，再说漂来了瓶子', () => {
  g.enter('shop'); g.open('shop:x'); expect(g.notices.value).toEqual([{ kind: 'item', id: 'x' }, { kind: 'bottle', id: 'third' }]);
  g.openNotice(); expect(g.panel.value).toBe('items'); expect(g.chosen.value).toBe('x'); expect(g.notices.value).toHaveLength(1);
  g.openNotice(); expect(g.panel.value).toBe('bottles'); expect(g.bottle.value).toBe('third'); expect(g.progress.value.read).toEqual(['third']);
  g.dropNotice(); expect(g.notices.value).toEqual([]);
});
test('自己打开了那只瓶子，它的提示就撤掉', () => { g.enter('shop'); g.open('shop:x'); g.openBottles('third'); expect(g.notices.value).toEqual([{ kind: 'item', id: 'x' }]); });
test('点房子进门，点柜子开展柜，点沙滩开漂流瓶', () => {
  g.touch('place:shop'); expect(g.place.value).toBe('shop');
  g.touch('shop:x'); expect(g.panel.value).toBe('collection'); expect(g.session.value?.talk).toBe('shop:x');
  g.panel.value = null; g.choose(0); g.touch('shop:x'); expect(g.panel.value).toBe('collection'); expect(g.session.value).toBeNull();
  g.enter('shore'); g.touch('shore:bottles'); expect(g.panel.value).toBe('bottles'); expect(g.bottle.value).toBeNull();
  g.panel.value = null; g.touch('place:locked'); expect(g.place.value).toBe('shore');
});
test('开场选了去看瓶子：到岸边，并打开漂流瓶', () => {
  const f = files(); f['talks/shore.yaml'].intro.start.choices.push({ zh: '看', en: 'Look', bottles: true });
  const h = createGame(validate(f).content!, storage, () => {}, 'zh'); h.start(); h.choose(1);
  expect(h.screen.value).toBe('place'); expect(h.place.value).toBe('shore'); expect(h.panel.value).toBe('bottles');
});
```

`fixture.ts` 的 `talks/shore.yaml` 加 `bottles: one('瓶子')`。原有断言 `seen` 恰好等于某值的测试不变。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/bottles.test.ts tests/unit/save.test.ts tests/unit/game.test.ts`
- [ ] **Step 3: 实现**　`game.ts` 里所有改动 `seen`、`keys` 的地方改走一个内部函数：先算物品和瓶子有没有增加，再更新进度、把新的接到 `notices`。载入和重新开始时只收瓶子，不进队列。`Place.tsx` 的 `open` 删掉，画面和按钮都改用 `game.touch`；`Browse` 面板暂时改名 `collection`。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run build`
- [ ] **Step 5: 提交**　`feat: bottles arrive as the island is explored`

---

### Task 3: 名字和人物页

**Files:**
- Create: `src/ui/Character.tsx`、`tests/e2e/character.spec.ts`
- Modify: `src/ui/{Title,Contact,Menu,App,Log}.tsx`、`src/ui/styles.css`、`src/main.tsx`、`src/content/{types,validate}.ts`、`index.html`、`content/{skills,ui,contact}.yaml`
- Test: `tests/unit/{content,validate}.test.ts`、`tests/e2e/{map,a11y}.spec.ts`

**Interfaces:**
- Produces: `Skill.intro: Text`（一句自我介绍，必填）；`Character({ game })`；测试编号 `character`、`skill`

- 标题页：作品名下面一行 `Alexander Du`，两种语言都有。联系方式面板和不支持 WebGL 的页面，第一行是名字。网页标题 `离岸 · Alexander Du` / `OFFSHORE · Alexander Du`；`index.html` 的 `<title>` 同中文，并加一句 `description`：`Alexander Du 的个人主页：一座可以逛的岛。/ Alexander Du’s homepage, in the form of an island.`
- `contact.yaml` 先放 GitHub 一项：`https://github.com/AlexanderYWHDu`。邮箱等用户给。
- 人物页：四列，窄于 720 像素时改成四段。列头是属性名和数值；每列六个按钮，写技能名和五个圆点（实心数等于数值），按钮的无障碍名是“逻辑思维，5 / 5”。点开后在同一列里显示 `cares` 和 `intro`，再点收起，一次只开一个。圆点用属性色，不靠颜色区分实心和空心。
- 24 句 `intro`：第一人称，由那个声音自己说，20 个汉字上下，只展开它的 `cares`，不写用户的经历；数值高的口气更笃定，数值低的更没底气。例：`later` “这句介绍我明天写。” / “I’ll write this one tomorrow.”
- 对话栏里技能名后面的数字不变，仍是 `属性 数值`。
- 菜单加“人物”和“漂流瓶”（后者 Task 4 接上）。共 8 个按钮，折叠的界线从 640 像素改为 860 像素；1280 宽的窗口里排成一行，不换行。

- [ ] **Step 1: 写失败的测试**

```ts
// content.test.ts
test('每个技能都有自我介绍，长短合适，各不相同', () => {
  for (const s of c.skills) { expect(s.intro.zh.length, s.id).toBeLessThanOrEqual(36); expect(s.intro.en.length, s.id).toBeLessThanOrEqual(110); }
  expect(new Set(c.skills.map((s) => s.intro.zh)).size).toBe(24);
});
// character.spec.ts
test('人物页：四项属性、24 个技能，点开一个看介绍', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh'); await btn(page, '人物').click();
  const sheet = page.getByTestId('character');
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveText([/智力\s*5/, /精神\s*4/, /体格\s*3/, /身手\s*3/]);
  await expect(sheet.getByTestId('skill')).toHaveCount(24);
  await sheet.getByRole('button', { name: '内陆帝国，5 / 5' }).click(); await expect(sheet).toContainText('离海最远的那块地方');
  await sheet.getByRole('button', { name: '平衡感，3 / 5' }).click(); await expect(sheet).not.toContainText('离海最远的那块地方');
});
test('手机上人物页能滚到最后一个技能', async ({ page }) => { /* 390×664：最后一个 skill 滚动后可见，且横向不溢出 */ });
test('标题页写着名字', async ({ page }) => {
  for (const lang of ['zh', 'en']) { await page.goto(`/?lang=${lang}`); await expect(page.getByText('Alexander Du', { exact: true })).toBeVisible(); await expect(page).toHaveTitle(/Alexander Du/); }
});
test('电脑上菜单排成一行', async ({ page }) => { /* 1280×720、两种语言：所有菜单按钮的 y 相同，且不压住标题 */ });
// a11y.spec.ts：人物页（点开一个技能后）没有问题
// map.spec.ts：“联系方式为空时照实说”改为“联系方式写着名字和 GitHub”
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/content.test.ts`；`npx playwright test character map a11y`
- [ ] **Step 3: 实现**
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test character map a11y opening`
- [ ] **Step 5: 提交**　`feat: the name up front, and a page for the voices`

---

### Task 4: 漂流瓶面板、提示和首批内容

**Files:**
- Create: `src/ui/Bottles.tsx`、`src/ui/Toast.tsx`、`tests/e2e/bottles.spec.ts`、`content/bottles/{02-lately,03-finder,04-loop,05-margins,06-credits,08-three-records}.yaml`
- Modify: `src/ui/{App,Menu}.tsx`、`src/ui/styles.css`、`content/bottles/01-introduction.yaml`、`content/talks/shore.yaml`、`content/ui.yaml`
- Test: `tests/unit/content.test.ts`、`tests/e2e/{a11y,opening}.spec.ts`、`tests/e2e/steps.ts`

**Interfaces:**
- Consumes: `game.{notices,bottle,openBottles,openNotice,dropNotice}`、`unread`
- Produces: `bottles.ts` 的 `letter(b: Bottle, lang: Lang): { text: string; lang: Lang; only: boolean }`，`only` 表示缺当前语言、换成了另一种；测试编号 `bottles`、`bottle`（正文）、`toast`

- **面板**：列表按收到的先后，每行是标题和日期，没读过的前面有圆点并写“没读过”。点开在同一个面板里显示标题、日期、图片、正文，有“回到瓶子堆”按钮；翻开就算读过。正文按空行分段。缺当前语言时显示另一种，标上 `lang`，并注明“这一只只有中文。” / “This one is only in English.”
- **菜单按钮**：未读时显示数字，无障碍名是“漂流瓶，3 只没读过”；菜单折叠时，“菜单”按钮上也有一个点。
- **提示**：右上角，菜单下方。只在 `panel` 为空、并且在房间或地图时显示队首一条，7 秒后收起，鼠标停在上面或焦点在里面时不计时。整条是一个按钮，旁边有关闭按钮。文字：“漂来一只瓶子：〈标题〉” / “A bottle has washed up: 〈title〉”；“想起来了：〈名字〉” / “You remember this: 〈name〉”。外层是始终存在的 `role="status"`，不移动焦点。减弱动态效果时直接出现和消失。
- **开场**：`shore:intro` 的 `wake` 在“眼前只有海”后面加一句旁白：“脚边的沙上搁着几只瓶子，瓶口塞得很紧。” / “A few bottles lie on the sand by your feet, corked tight.” 选项加在最前面：“走过去看看瓶子。” / “Go and look at the bottles.”（`bottles: true`）。原有两个选项不变。
- **`shore:bottles` 对话**（第一次点沙滩时听到）：旁白说沙子只有这一小片，像是有人倒在这里的；整理说它们是一只一只摆好的，浪不会这样摆。界面名“沙滩上的瓶子” / “Bottles on the sand”。

首批瓶子，全部 `draft: true`，用第一人称“我”，每只 60～200 个汉字：

| 文件 | 标题 | 条件 | 内容 |
|---|---|---|---|
| `01-introduction` | 自我介绍（没写完） / An introduction, unfinished | 无 | 我叫 Alexander Du。做能动的东西，也听唱片、看书、看电影。写到“我是一个……”就停住了。落款 Alexander Du |
| `02-lately` | 最近在做的事 / What I’m working on | 无 | 三个项目各一句，只用设计文档 5.2 的事实 |
| `03-finder` | 写给捡到的人 / To whoever finds this | 无 | 岛上四间房各有什么；每间藏了一把钥匙，不找也能逛；右上角有联系方式 |
| `04-loop` | 循环播放 / On repeat | `hasKey: record-shop-key` | 听得最多的是《恋人へ》；同一首歌听很多遍以后，还算不算在听 |
| `05-margins` | 空白处 / In the margins | `hasKey: bookshop-key` | 四本书都没给我答案，我喜欢它们大概正因为这样 |
| `06-credits` | 片尾字幕 / While the credits roll | `hasKey: screening-room-key` | 灯亮以前不想站起来的那几分钟 |
| `07-heads` | 几个注意力头 / A handful of heads | `seen: work:induction-heads` | GPT-2 里认得出“前面出现过”的那几个头；两个没成功的结果也写进去了 |
| `08-three-records` | 三张唱片 / Three records | `wall: record-shop` | 波萨诺瓦、艺术摇滚、日本电子乐放在一起，像三个不认识的人坐同一张桌子 |
| `09-drafts` | 改了很多遍 / Many versions | `hasKey: workshop-key` | 改到最后，留下的常常是第二版 |
| `10-car` | 小车还没上路 / The car hasn’t left yet | `hasItem: ros-car` | 它已经看得见墙，还没有自己走过一步 |

07、09、10 引用的东西在 Task 8 才有，那时再加这三个文件。

- [ ] **Step 1: 写失败的测试**

```ts
// content.test.ts
test('一开始就有三只瓶子，第一只写着名字', () => {
  const first = c.bottles.filter((b) => !b.needs); expect(first.map((b) => b.id)).toEqual(['introduction', 'lately', 'finder']);
  for (const l of ['zh', 'en'] as const) expect(first[0]!.body[l]).toContain('Alexander Du');
});
test('瓶子和台词都不说破岛是怎么回事', () => {
  const said = JSON.stringify([c.bottles, c.talks, c.items, c.keys]);
  expect(said).not.toMatch(/航行|船长|动力室|燃料|\bsail|captain|engine room|\bfuel/i);
});
// 开场不超过 12 行的测试保留（现在最长 10 行）
// bottles.spec.ts
test('开场去看瓶子，读完一只，未读数减一', async ({ page }) => { /* 走完开场选“走过去看看瓶子。”；菜单按钮名“漂流瓶，3 只没读过”→读第一只→“漂流瓶，2 只没读过”；回列表后那一行没有“没读过” */ });
test('拿到钥匙后，收好弹窗才出现提示，点开直接看', async ({ page }) => {
  /* takeKey(page, false)：toast 没有内容；点“收好”后 toast 含“循环播放”，且焦点不在 toast 里；点它，bottle 里是这一只 */ });
test('提示自己会收起，鼠标停着就不收', async ({ page }) => { /* page.clock：停在上面快进 10 秒仍在；移开快进 7.5 秒后消失 */ });
test('手机上长正文能滚到底', async ({ page }) => { /* 375×553：翻开“写给捡到的人”，最后一段滚动后可见，横向不溢出 */ });
// bottles.test.ts
test('只写了一种语言的瓶子，另一种界面也读得到', () => {
  const b = c.bottles.find((o) => o.id === 'third')!;
  expect(letter(b, 'en')).toEqual({ text: b.body.zh, lang: 'zh', only: true }); expect(letter(b, 'zh').only).toBe(false);
});
```

a11y 加漂流瓶列表、正文和提示三处。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/content.test.ts tests/unit/bottles.test.ts`；`npx playwright test bottles`
- [ ] **Step 3: 实现**
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test bottles opening a11y map`
- [ ] **Step 5: 提交**　`feat: read what the sea brings in`

---

### Task 5: 岸边的沙滩、房子和凸起

**Files:**
- Modify: `src/rooms/{shore,index,types}.ts`、`src/ui/{Place,names}.tsx/.ts`、`content/talks/shore.yaml`、`content/ui.yaml`
- Test: `tests/unit/shore.test.ts`、`tests/unit/rooms.test.ts`、`tests/unit/scene.ts`、`tests/e2e/opening.spec.ts`

**Interfaces:**
- Consumes: `onSand(p)`、`game.touch('place:…')`
- Produces:

```ts
export interface Outside { lit: string[]; bottles: boolean[] }                          // rooms/types.ts
export interface Room { /* 原有 */ sync?(now: Outside): void }                          // 进度变了，不重建场景就更新
export function loadRoom(place: string, works: Work[], now: Outside): Promise<Room>;
export function buildShore(now: Outside): Room;
export function hidden(room: Room, v: number, h: THREE.Object3D, points: THREE.Vector3[]): number;   // 从 rooms.test.ts 移到 scene.ts
```

- **沙滩**：石台外沿（z = −2.6）以南一小片，x −3.4～2.6，z −2.7～−5.6，比石台低 0.3，边缘不规则，靠水一侧颜色变深。石台的直边仍然看得见。热点 `shore:bottles`，朝向 0，包括沙面和瓶子。
- **瓶子**：始终建 6 只，`sync` 决定显示几只。长 0.42 左右，绿、棕、无色玻璃，软木塞，里面有纸卷；三只躺、两只斜插、一只立着。没读过的，瓶口有暖光（自发光，不加灯）；读过的瓶口是暗的，纸卷不见。有两只的瓶口熏黑。
- **房子**：四栋各自是热点 `place:<地点>`，朝向 1，名字取地点名；原来的 `shore:lamps` 只剩四根灯柱。小路不变。
- **凸起**：热点 `shore:bow`，朝向 1，在 z ≈ 21.5 的草坡尽头：宽 5、高 1.2 的平缓土丘，背面接一段低矮的石头护边，没有窗和门。挡住它的那丛灌木（x 0.2，z 20.6）移到 x 3.4。界面名“前头的凸起” / “The rise up front”。对话两句：旁白“岛的最前头鼓起一块，草长得比别处矮。” / “Right at the front the ground swells up. The grass is shorter there.”；拆解“下面是空的？还是我想多了。” / “Is it hollow? Or is that just me.”
- `Place.tsx` 在 `progress` 变化时调用 `room.sync`。

- [ ] **Step 1: 写失败的测试**

```ts
// shore.test.ts，none = { lit: [], bottles: [] }
test('面前是海、礁石和瓶子，身后是四栋房子、灯、小路和凸起', () => {
  expect(at(0)).toEqual(['shore:sea', 'shore:rocks', 'shore:bottles']);
  expect(at(1)).toEqual(['place:record-shop', 'place:bookshop', 'place:screening-room', 'place:workshop', 'shore:lamps', 'shore:path', 'shore:bow']);
});
test('瓶子跟着进度变，不用重建', () => {
  const r = shore.buildShore(none), shown = () => bottles(r).filter((b) => b.visible).map((b) => b.userData.unread);
  expect(shown()).toEqual([]); r.sync!({ lit: [], bottles: [true, true, false] }); expect(shown()).toEqual([true, true, false]);
  r.sync!({ lit: [], bottles: [false, false, false] }); expect(shown()).toEqual([false, false, false]);
});
test('六只瓶子在电脑和手机上都看得见', () => {
  /* 视角 0，(1.6, 58°) 和 (0.95, 68°)：每只中心投影后 |x|、|y| < 0.9，且没有被别的东西挡住 */ });
test('站在岸边看得见前头的凸起', () => { /* 视角 1：取土丘正面上半部的 9 个点，hidden < 0.35 */ });
test('点到房子的墙，就是点到那间房', () => { /* 视角 1 的眼睛朝每栋房子正面中心射线，第一个热点是 place:<id> */ });
```

`bottles(r)` 收集 `userData.bottle` 为真的物体。`opening.spec.ts`：岸边两个朝向的按钮列表按上面更新；新增“转身点唱片店，直接进门，爵士先开口”；“醒来就转身”改为看见四个房间名。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/shore.test.ts`
- [ ] **Step 3: 实现**
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test opening bottles map`
- [ ] **Step 5: 看图**　起开发服务器，截 1280×720 和 390×844 两个朝向：沙滩读得出是沙滩，石台边缘是直的，凸起平缓。`node scripts/measure.mjs shore` 每帧 ≤16 ms。
- [ ] **Step 6: 提交**　`feat: bottles on the sand, houses you can walk into`

---

### Task 6: 展柜

**Files:**
- Create: `src/ui/Collection.tsx`、`tests/e2e/collection.spec.ts`
- Delete: `src/ui/Browse.tsx`
- Modify: `src/ui/{Place,App}.tsx`、`src/ui/styles.css`、`src/rooms/screening-room.ts`、`content/{places,ui}.yaml`、`content/talks/{record-shop,bookshop,screening-room}.yaml`、`README.md`
- Test: `tests/unit/{content,rooms}.test.ts`

**Interfaces:**
- Consumes: `c.shelves['<地点>:<browse>']`
- Produces:

```ts
export interface Card { name: string; image?: string; talk?: string }                   // image 是完整路径
export function cards(c: Content, place: string, lang: Lang): Card[];                    // 先是没上墙的作品（covers/，可点），再是展柜文件里的（shelves/）
```

- 面板宽 `min(960px, 100vw - 32px)`。一排横向滚动的卡片，`scroll-snap`；图片高度固定，宽度按原图比例，不裁切、不变形，下面是名字。没有图片时是写着名字的纸卡。
- 前后箭头按钮，到头时禁用；左右键走一张，只在面板里起作用；滚轮竖着滚也横着走；鼠标可以拖，拖动超过 6 像素不算点击；手机直接滑。图片 `loading="lazy"`。
- 一件都没有时写“还空着。” / “Nothing in here yet.”，不显示箭头。面板标题是柜子的名字，例如“唱片箱”。
- 放映室的展柜换到海报下面：`browse: chest`，热点和对话 `screening-room:chest`，名字“海报柜” / “Poster chest”；朝向 3，宽 3.6、高 0.72、深 0.42 的矮柜，浅抽屉，铜拉手，上沿一道防滑栏。东墙的胶片柜保留为普通物品。
- 三段柜子的话不再说里面是空的，因为展柜会有东西。唱片箱改为：“每张之间都垫了一块软木，怎么晃也不会碰着。” / “There’s a slip of cork between every two. Shake it all you like, nothing knocks.” 书架保留铜栏和“以后”两句，删掉“现在架子是空的”。海报柜写两句：旁白说抽屉拉开一半会自己停住；拆解说关上时要按一下锁扣，不然它会自己滑出来。

- [ ] **Step 1: 写失败的测试**

```ts
// content.test.ts，fixture 内容：作品 b 不在墙上、有图；展柜里一件有图、一件没有
test('展柜先放没上墙的作品，再放展柜文件里的', () => expect(cards(f, 'shop', 'zh')).toEqual([
  { name: '《乙》', image: '/covers/b.jpg', talk: 'work:b' }, { name: '丙', image: '/shelves/c.jpg' }, { name: '丁' }]));
test('柜子的话不说里面是空的', () => {
  for (const p of c.places) if (p.browse) expect(JSON.stringify(c.talks[`${p.id}:${p.browse}`])).not.toMatch(/空|empty|blank/i);
});
// rooms.test.ts：每间房 `${id}:${browse}` 的热点在朝向 3
// collection.spec.ts
test('空展柜照实说', async ({ page }) => { /* 唱片店转到西墙，点“唱片箱”：面板标题“唱片箱”，写着“还空着。”，没有箭头；关上后对话栏里是箱子的话 */ });
test('第二次点只开展柜，不重说一遍', async ({ page }) => { /* 历史行数不变 */ });
```

  有内容的展柜用组件测试页：`tests/e2e/shelf.html` 引入 `Collection`，喂 40 张用 canvas 画出的横竖不一的图片。断言：每张图的显示比例与原图相差 <1%；按右键滚到第二张而 `game.view` 不变；滚到底后“后一张”禁用；拖动 200 像素后没有触发点击；375 宽时页面不横向溢出。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/content.test.ts tests/unit/rooms.test.ts`；`npx playwright test collection`
- [ ] **Step 3: 实现**　组件测试页只在开发服务器提供，不进构建产物；`playwright.config.ts` 为它加第二个 `webServer`：`npx vite --port 5193 --strictPort`。
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test collection screening-room a11y`
- [ ] **Step 5: 提交**　`feat: a cabinet to slide through under every wall`

---

### Task 7: 道具栏里的物品和小车模型

**Files:**
- Create: `src/rooms/model.ts`、`src/rooms/car.ts`、`tests/unit/model.test.ts`
- Rename: `src/stage/keyview.ts` → `src/stage/modelview.ts`；`src/ui/KeyModel.tsx` → `src/ui/Model.tsx`
- Modify: `src/rooms/key.ts`、`src/ui/{Items,KeyFound}.tsx`、`content/ui.yaml`
- Test: `tests/unit/key.test.ts`、`tests/e2e/map.spec.ts`

**Interfaces:**
- Produces:

```ts
// model.ts
export interface ModelScene { scene: THREE.Scene; camera: THREE.PerspectiveCamera; model: THREE.Group; update(t: number, calm: boolean, turned: number): void; dispose(): void }
export const MODELS: readonly string[];                      // 有模型的钥匙和物品
export function buildModelScene(id: string): ModelScene;     // 没有就抛错，消息里有编号
// key.ts 只剩形状：export const KEY_SHAPES: Record<string, (kit: Kit, model: THREE.Group) => void>
// car.ts
export interface Car { update(t: number, calm: boolean): void }
export function buildCar(kit: Kit, parent: THREE.Object3D): Car;   // 长 1（沿 x，车头朝 +x），轮子落在 y = 0
// Model.tsx
export function Model(p: { id: string; painted: boolean; live?: boolean; outline: JSX.Element }): JSX.Element;
```

- **小车**（对照用户给的照片）：黑色双层底盘，铜柱撑起上层板；四只黑胎红圈的轮子，前轮微微转向；前面一条横向的深度相机，两只镜头；上层板上一块绿色电路板、几根彩色排线；最上面是黑色圆柱激光雷达，每 3 秒转一圈，减弱动态效果时不转。不写任何字。
- 物品的镜头略俯视，模型水平放，拖动绕竖轴转；钥匙的姿势和现在一样。
- **道具栏**：钥匙一栏之后，想起过物品才出现“物品” / “Things”一栏，每件是一个按钮（模型和名字），选中的在动，下面显示它的 `memory`。钥匙和物品合起来只有一件被选中，初值是 `game.chosen`，没有就取最后一把钥匙。不显示空格，不提数量。
- `itemsWait` 删掉：四间房都开着，不会再有“门还没开”。集齐后不出现提示。

- [ ] **Step 1: 写失败的测试**

```ts
// model.test.ts
test('钥匙和物品都有模型', () => expect([...content.keys, ...content.items].filter((o) => !MODELS.includes(o.id))).toEqual([]));
test('没有模型直接报错', () => expect(() => buildModelScene('nope')).toThrow(/nope/));
describe.each(MODELS)('%s', () => { /* 从 key.test.ts 移来：转到哪边都在画面里、减弱动态时不自己动但能拖、dispose 全部释放 */ });
test('小车：四只轮子、一只雷达，轮子着地', () => { /* userData.part 为 'wheel' 的 4 个、'lidar' 的 1 个；包围盒 min.y 在 ±0.01 内，长 0.95～1.05 */ });
test('减弱动态效果时雷达不转', () => { /* update(1,true) 与 update(9,true) 的 lidar 旋转相同；calm=false 时不同 */ });
```

`key.test.ts` 里“钥匙高大于宽”只对钥匙断言。物品一栏的浏览器测试要有真物品，放在 Task 8。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/model.test.ts tests/unit/key.test.ts`
- [ ] **Step 3: 实现**　先移动和改名，跑通原有测试，再加小车。
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test map a11y`
- [ ] **Step 5: 提交**　`feat: the car, and room for things you remember`

---

### Task 8: 工作室的文案、项目和第四把钥匙

**Files:**
- Create: `content/talks/workshop.yaml`、`content/works/project-{1-learning-ros2,2-bsi,3-induction-heads}.yaml`、`content/bottles/{07-heads,09-drafts,10-car}.yaml`
- Modify: `content/{keepers,keys,places,items,ui}.yaml`、`src/rooms/key.ts`、`src/ui/names.ts`
- Test: `tests/unit/{content,key,model}.test.ts`

**Interfaces:**
- Produces: 钥匙 `workshop-key`；机器人 `draft`；作品 `learning-ros2`、`bsi`、`induction-heads`（`kind: project`，不写 `by`）；物品 `ros-car`；`places.yaml` 的工作室写上 `key: workshop-key`、`browse: drawers`，`open` 仍为 `false`，Task 9 再打开
- `workTitle`：项目不加书名号

**三个项目**，每个 `start` 4～6 行、至少两个声音，再有 `how`（怎么做）和 `state`（做到哪一步）两段，每段都能打开外链：

| 编号 | 标题 | 事实（只写这些，年份都不写） |
|---|---|---|
| `learning-ros2` | ROS2 小车 / ROS 2 Car | 让阿克曼小车在没有地图的家里自己探索，按 B→A→C 找到站点，再回来。`state`：收到了真的雷达数据，运动学和停车决策跑通了预览；实车只做过只读验证，还没有自己上过路。链接 `https://github.com/AlexanderYWHDu/Learning-ROS2` |
| `bsi` | 脑脊接口 / Brain–Spine Interface | WashU 的 Seáñez 实验室。不开刀，从头皮脑电里解码想动腿的意图，再触发经皮脊髓电刺激。用户负责的部分不写，也不暗示。链接 `https://source.washu.edu/2025/05/brain-decoder-controls-spinal-cord-stimulation/` |
| `induction-heads` | Induction Heads in GPT-2 Small | 在 GPT-2 small 里找出“前面出现过 A B，再见到 A 就猜 B”的回路：L4H11 接到五个头。用五种独立的方法验证。`state`：两个没成功的结果也写了。链接 `https://github.com/AlexanderYWHDu/Induction_Head` |

**`workshop.yaml`**：

| 对话 | 名字 | 要点 |
|---|---|---|
| `keeper` | 草稿 / Draft | 一直在改同一张图，每句话都想撤回重说。`start`、`back`、`look`、`sheet`、`whose`、`hint`、`under`、`after`，选项结构和二十四相同；`whose`：店主每次说“这是最后一版” |
| `sheet` | 图纸 / Drawing | 同一样东西画了很多遍，擦痕叠着擦痕，画的是一把带齿轮的钥匙。拿走钥匙后改听：图纸平了，原来一直鼓着一块 |
| `ros-car` | 工作台上的小车 / The car on the bench | 雷达在转，看得见你。手痒、拆解各一句。看过即想起来 |
| `drawers` | 图纸柜 / Plan chest | 展柜。一层一层的浅抽屉，抽屉口有挡条 |
| `window` | 大窗 / Big window | 水往后走。奥卡姆剃刀给出一个太简单的解释 |
| `stool` | 圆凳 / Stool | 凳子拧死在地上，高度正好是你的 |
| `tools` | 工具墙 / Tool wall | 每件工具都有画好的轮廓和卡扣，少一件看得出来，一件都没少 |
| `greenlamp`、`redlamp`、`door`、`lit` | 与其他房间相同 | 每段各写新句子，不重复前三间 |

**拿钥匙的走法**：看过 `sheet` 后，草稿多出“你画的是什么？” → `sheet` → “图纸能拿起来看看吗？” → `under`（钥匙压在下面，草稿一直以为是图纸没铺平）→ “收好钥匙。” 不看图纸、看过三样东西也行：“你有没有见过一把钥匙？” → `hint` → `under`。

**钥匙**：匙柄是一只八齿齿轮，中间一个小孔；匙齿是一段等距的方牙，像齿条。记忆：“匙柄是一只小齿轮。单独一只齿轮什么也带不动，有人还是把它磨得很圆。” / “The bow is a small gear. One gear on its own drives nothing, and still somebody filed it perfectly round.”
**物品** `ros-car`：ROS2 小车 / The ROS 2 car。记忆：“四只轮子，一只一直在转的眼睛。它还没有自己出过门，但已经知道墙在哪里。” / “Four wheels and an eye that never stops turning. It hasn’t been out on its own yet, but it knows where the walls are.”

- [ ] **Step 1: 写失败的测试**　`describe.each` 的房间列表加 `workshop`；“再找机器人说话”同样加；`key.test.ts` 的编号加 `workshop-key`，“形状各不相同”改为四把。

```ts
test('问草稿钥匙，不必先看过图纸也能拿到', () => {
  const t = c.talks['workshop:keeper']!; expect([...paths(t, 'hint')].some((n) => t[n]!.choices.some((o) => o.gives === 'workshop-key'))).toBe(true);
});
test('拿走钥匙以后，图纸平了', () => { const p = takeKey(fresh(), 'workshop-key'); expect(hears(p, 'workshop:sheet')).not.toEqual(hears(fresh(), 'workshop:sheet')); });
test('项目都有外链，不写作者，中文标题不加书名号', () => {
  const all = c.works.filter((w) => w.kind === 'project'); expect(all.map((w) => w.id)).toEqual(['learning-ros2', 'bsi', 'induction-heads']);
  for (const w of all) { expect(w.links).toHaveLength(1); expect(w.by).toBeUndefined(); expect(workTitle(w, 'zh')).not.toMatch(/[《》]/); }
});
test('BSI 只写公开的内容', () => expect(JSON.stringify([c.works.find((w) => w.id === 'bsi'), c.talks['work:bsi']])).not.toMatch(/我负责|我的数据|受试者|\bparticipants?\b|\bsubjects?\b|%/i));
test('十只瓶子都等得到', () => {
  const p = c.keys.reduce((q, k) => takeKey(q, k.id), seenAll); expect(receive(c, p).fresh).toHaveLength(10);
});
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/content.test.ts tests/unit/key.test.ts tests/unit/model.test.ts`
- [ ] **Step 3: 写内容和齿轮钥匙**　写完把全部新句子从头念一遍：删掉解释玩笑的句子、和前三间重复的句式、替用户编的经历。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run build`
- [ ] **Step 5: 提交**　`feat: what the workshop has to say`

---

### Task 9: 工作室和草稿

**Files:**
- Create: `src/rooms/workshop.ts`、`src/rooms/draft.ts`、`tests/e2e/workshop.spec.ts`
- Modify: `src/rooms/index.ts`、`content/places.yaml`（`open: true`）
- Test: `tests/unit/rooms.test.ts`、`tests/e2e/{map,a11y,playthrough}.spec.ts`

**Interfaces:**
- Consumes: `buildShell`、`buildDoor`、`buildChassis`、`cover`、`buildCar`
- Produces: `buildWorkshop(works: Work[]): Room`；`buildDraft(kit, parent): { update(t, mood): void }`

**颜色**：灰白墙，浅灰木地板，钢蓝和橙色点缀，和唱片店的青绿、书店的胡桃、放映室的酒红一眼能分开。**外壳** X 3.6、Z 3.4、H 3.1，四个朝向的眼睛位置从前三间取。

| 朝向 | 摆什么 |
|---|---|
| 北 | 斜面大绘图桌，桌上的 `sheet`；草稿 `keeper` 站在桌子左边，不挡图纸；`stool` 在桌前 |
| 东 | `window`：一扇宽窗，分六格；窗下工作台，台上 `ros-car`（长 0.5）；`greenlamp` |
| 南 | `door`；`tools` 在门右边 |
| 西 | 三块图板，每块宽 0.86、高 1.1，间距 1.05，画成蓝图、方格纸、牛皮纸三种底；下面 `drawers`，宽 3.2、高 0.76；`redlamp` |

**草稿**：头是一盏台灯，灯罩里两只眼睛；身体是一块直立的小图板；右臂是平行尺绘图臂，末端夹一支铅笔，左手拿橡皮。平时画一笔、擦一下；说话时灯罩抬起来看人，铅笔停在半空。不参照任何现成的台灯角色：灯罩是方的，有三条腿和两只手。

- [ ] **Step 1: 写失败的测试**　`rooms.test.ts` 的 `builders` 加 `workshop`，原有全部检查照跑。`playthrough` 加工作室一段（keeper 路线 `sheet`、`under`、`key`，之前先看 `sheet`），道具栏断言改为 4 格全满、有“物品”一栏、没有 `hint`；走完后漂流瓶未读数大于 0。删掉“没开放的房间进不去”和“开着的房间都点亮以后”两条浏览器测试（单元测试已覆盖第一条，第二条的情形不再存在）。

```ts
// workshop.spec.ts
test('看过小车：弹出“想起来了”，点开道具栏，小车在转', async ({ page }) => { /* toast 含“ROS2 小车”；点开后 items 里“物品”一栏有 1 件、被选中、canvas[data-live] 恰好 1 个 */ });
test('看过图纸，问草稿，拿到钥匙', async ({ page }) => { /* 照 screening-room.spec 的写法 */ });
test('项目的外链打开仓库', async ({ page, context }) => { /* 拦截新页面，网址等于 yaml 里的链接 */ });
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/rooms.test.ts`
- [ ] **Step 3: 实现**
- [ ] **Step 4: 运行，确认通过**　`npm test && npx playwright test`
- [ ] **Step 5: 看图**　1280×720 和 390×844 截四个朝向，对照 Global Constraints 和上表；机器人、图纸、小车在画面里都认得出来。
- [ ] **Step 6: 提交**　`feat: open the workshop`

---

### Task 10: 收尾

**Files:**
- Modify: `README.md`、`scripts/measure.mjs`、`public/covers/README.txt`、`package.json`（版本 0.3.0）
- Test: 全部

- [ ] **Step 1: 性能**　`measure.mjs` 的存档加第四把钥匙和 `workshop:ros-car`。逐个运行 `shore`、`workshop`、`items`，一次一个，每次约一分钟；机器空闲内存低于 1.5 GB 时先等。每帧 ≤16 ms；超出就先减阴影和小零件，再减贴图。
- [ ] **Step 2: 体积和构建**　`npm run build && node scripts/check-size.mjs`，≤500 KB。
- [ ] **Step 3: 说明**　README 写清：怎么加瓶子、去掉草稿标记、放展柜图片（`public/shelves/`，长边 1200 像素左右）、改技能介绍、改名字和联系方式；更新条件表、性能表和当前进度。
- [ ] **Step 4: 全部测试**　`npm test && npm run e2e`
- [ ] **Step 5: 自己走一遍**　中文和英文各从“醒来”走到四间房全亮，另用一份第二期的旧存档打开一次。
- [ ] **Step 6: 提交**　`docs: how to fill bottles and shelves`

结束后请没参与实现的人按 `Review Focus` 复查整条分支，再交给用户看。合并和推送另行询问。

## 留给用户的事（不阻塞）

- 改 10 只瓶子的草稿；过目 24 句技能介绍。
- BSI 里自己负责的部分，一两句可以公开的话。
- 展柜图片和名字；想公开的联系方式。
