# 离岸 第二期（书店和放映室）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 书店和放映室可以完整地逛：两间房、两个机器人、九件藏品、两把各不相同的钥匙，中英双语。

**Architecture:** 沿用第一期的分层，不加新系统。先把只认唱片店的地方改成认数据（翻找处、钥匙模型、房间外壳），再各用一组文案加一个场景文件加出两间房。钥匙的发现条件只靠对话里的 `needs`，不写特例代码。

**Tech Stack:** 与第一期相同（TypeScript strict、Vite 8、Three.js 0.188、Preact + signals、yaml、zod、Vitest、Playwright），不加依赖。

**Spec:** `docs/superpowers/specs/2026-12-28-offshore-design.md`

## Global Constraints

- 原创作品：机器人、台词、界面、版式全部原创，机器人不参照现成动画或游戏里的机体。“内陆帝国”只用名字。不仿画封面、海报、剧照或角色。
- 每条文字都有 `zh` 和 `en`，英文按语气重写。
- 没有鉴定、战斗、失败、经验值；技能数值只展示。
- 结局前，任何台词都不解释岛在航行，也不点破“店主”是谁。
- 涉及真实经历的句子只用用户给的材料。这九件作品用户只给了名字，所以只写作品气质，不写“你第一次看它时”之类的话。
- 作品内容只用下面“作品事实”表里的，不引用原文、台词。
- 字体和脚本全部自带，运行时不请求任何第三方域名。
- 每帧不超过 16 毫秒（用户现在的电脑）；近三年中端手机不低于 30 帧。首屏资源 gzip 后不超过 500 KB，房间按需加载。
- 全程键盘可玩；文字对比度达到 WCAG AA；`prefers-reduced-motion` 时画面静止。
- 每间房：四个朝向、一面重点藏品墙、机器人、一扇门、至少 3 件普通物品、至少 2 处线索；西墙红灯，东墙绿灯。

## Review Focus

1. 先逛放映室、再逛书店，最后才去唱片店：没有一句台词假定这是第几盏灯。（Task 1、Task 8）
2. 拿到钥匙后再翻同一本书、再问同一个机器人：不再给钥匙、不再弹窗、不再提示。（Task 4、Task 6）
3. 用户放进来的封面比例和展示位不同：居中裁切，不拉伸变形。（Task 3）
4. 道具栏里同时有三把钥匙：手机上也全部画得出来，不拖慢后面的房间。（Task 2）
5. 房间还在载入时就回地图、进了另一间：最后停在后进的那间，没有报错。（Task 7）

## 文件结构

| 路径 | 职责 |
|---|---|
| `src/content/{types,validate}.ts` | 加 `needs.seen`、`needs.hasKey`、`Place.browse`、双语的 `by` |
| `src/state/progress.ts` | 判断新的两种 `needs` |
| `src/rooms/key.ts` | 三把钥匙的模型，按编号取 |
| `src/rooms/shell.ts`（新） | 房间外壳和门，三间房共用 |
| `src/rooms/covers.ts`（新） | 占位封面和真图裁切，三间房共用 |
| `src/rooms/{bookshop,screening-room}.ts`（新） | 两间房 |
| `src/rooms/{catalogue,twenty-four}.ts`（新） | 索引、二十四（`index.ts` 已是加载入口，所以索引的文件叫 `catalogue.ts`） |
| `content/talks/{bookshop,screening-room}.yaml`（新） | 两间房的对话 |
| `content/works/book-*.yaml`、`film-*.yaml`（新） | 九件藏品，同一房间内按文件名排 |

## 作品事实

文案只能用这些和用户说过的话。《罪与罚》一行凭常识写成，还没查资料，Task 4 动笔前核对；其余已对照维基百科或检索到的资料。

| 编号 | 中文 / 英文标题 | 作者，年份 | 可以写的 |
|---|---|---|---|
| `the-trial` | 审判 / The Trial | 弗兰茨·卡夫卡，1925 | 一天早上被捕，始终不知道罪名；没写完，死后由朋友整理出版 |
| `vipers-tangle` | 蛇结 / Vipers’ Tangle | 弗朗索瓦·莫里亚克，1932 | 一个律师写给妻子的长信，本想死后才让她读；写着写着成了日记；恨慢慢松开 |
| `crime-and-punishment` | 罪与罚 / Crime and Punishment | 费奥多尔·陀思妥耶夫斯基，1866 | 书名里罪只占一小半，剩下的全是罚；发烧、楼梯、夏天的闷热 |
| `tractatus` | 逻辑哲学论 / Tractatus Logico-Philosophicus | 路德维希·维特根斯坦，1921 | 七个主命题，层层编号；最后一个下面没有任何补充 |
| `tatami-galaxy` | 四叠半神话大系 / The Tatami Galaxy | 汤浅政明，2010 | 11 集；同一段大学生活换一个选择重来；四叠半的房间 |
| `patlabor-2` | 机动警察剧场版 2 / Patlabor 2: The Movie | 押井守，1993 | 横滨湾大桥被导弹炸毁；东京进入戒严；和平是不是假的 |
| `sonny-boy` | 漂流少年 / Sonny Boy | 夏目真悟，2021 | 12 集；整个班级漂到另一个世界；不急着解释 |
| `terrorizers` | 恐怖分子 / Terrorizers | 杨德昌，1986 | 一通恶作剧电话连起几个陌生人；墙上由许多照片拼成的脸；结尾分不清哪段是真的 |
| `yi-yi` | 一一 / Yi Yi | 杨德昌，2000 | 小男孩拍别人的后脑勺，因为那是他们自己看不到的 |

《机动警察 2》不写下雪，《恐怖分子》里的丈夫不写成医生：前者没查到依据，后者与资料不符。

---

### Task 1: 让规则认得更多房间

**Files:**
- Modify: `src/content/types.ts`、`src/content/validate.ts`、`src/state/progress.ts`、`src/ui/Place.tsx`、`src/ui/Browse.tsx`、`src/rooms/record-shop.ts`、`src/rooms/index.ts`、`content/places.yaml`、`content/talks/record-shop.yaml`
- Test: `tests/unit/{validate,progress,content}.test.ts`、`tests/unit/fixture.ts`

**Interfaces:**
- Produces:

```ts
export interface Needs { anyWork?: string; stuck?: string; lacksKey?: string; hasKey?: string; seen?: string }  // seen：对话编号，如 'screening-room:can'
export interface Place { /* 原有字段 */ browse?: string }   // 翻找处的对话名，不带地点：'bins' | 'shelf' | 'cabinet'
export interface Work { /* 原有字段 */ by: Text }           // YAML 里可以写一个字符串，校验时两种语言都填它
```

- [ ] **Step 1: 写失败的测试**

```ts
// validate.test.ts，f = files()
test('作者可以只写一遍', () => expect(content().works[0]!.by).toEqual({ zh: 'A', en: 'A' }));
test('作者也可以分语言写', () => { const f = files(); f['works/a.yaml'].by = { zh: '甲', en: 'A' }; expect(validate(f).content!.works[0]!.by.zh).toBe('甲'); });
test('翻找处必须有对应的对话', () => { const f = files(); f['places.yaml'][1].browse = 'nope'; expect(validate(f).errors).toEqual(['places.yaml: browse 对话不存在 shop:nope']); });
test('needs.seen 必须是存在的对话', () => {
  const f = files(); f['talks/shop.yaml'].keeper.start.choices[1].needs = { seen: 'shop:nope' };
  expect(validate(f).errors.join()).toContain('needs.seen 对话不存在 shop:nope');
});
test('开放的房间必须有钥匙，而且拿得到', () => {
  const f = files(); f['talks/shop.yaml'].keeper.start.choices.pop();
  expect(validate(f).errors).toEqual(['places.yaml: shop 开放了，但没有任何对话给出 shop-key']);
});
// progress.test.ts
test('seen 和 hasKey', () => {
  const c = content(), p = fresh();
  expect(meets(c, p, { seen: 'shop:x' })).toBe(false); expect(meets(c, markSeen(p, 'shop:x'), { seen: 'shop:x' })).toBe(true);
  expect(meets(c, p, { hasKey: 'shop-key' })).toBe(false); expect(meets(c, takeKey(p, 'shop-key'), { hasKey: 'shop-key' })).toBe(true);
});
// content.test.ts：对每个 :lit 对话
test('点亮的台词不数这是第几盏', () => {
  for (const [id, t] of Object.entries(c.talks)) if (id.endsWith(':lit')) for (const l of t.start!.lines)
    expect(`${l.zh} ${l.en}`).not.toMatch(/[一二两三四]盏|第[一二三四]|\b(one|two|three|four|first|second|third|last)\b/i);
});
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/validate.test.ts tests/unit/progress.test.ts tests/unit/content.test.ts`
- [ ] **Step 3: 实现**　校验规则：岸边以外的开放房间必须写 `key`，并且有对话给出它。`Place.tsx` 用 `place.browse` 代替写死的 `bins`；`places.yaml` 给唱片店加 `browse: bins`。唱片店 `lit` 的内陆帝国改为：“这盏灯认得你。你把这里忘得很整齐，像收拾过行李。” / “This lamp knows you. You forgot this place so neatly, as if you’d packed.” `content.test.ts` 里原有的“西墙从左到右”和“唱片店的钥匙能拿到”改为按房间筛选。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run build`
- [ ] **Step 5: 提交**　`feat: let rooms name their browse place and gate talk on what was seen`

---

### Task 2: 三把钥匙，三个模型

**Files:**
- Modify: `src/rooms/key.ts`、`src/stage/keyview.ts`、`src/ui/{KeyModel,KeyFound,Items}.tsx`、`content/keys.yaml`、`content/places.yaml`
- Test: `tests/unit/key.test.ts`、`tests/e2e/map.spec.ts`、`tests/e2e/steps.ts`

**Interfaces:**
- Produces:

```ts
export const KEYS: readonly string[];                         // 有模型的钥匙编号
export function buildKeyScene(id: string): KeyScene;          // 编号没有模型时抛错
export function createKeyView(canvas, o: { id: string; calm: boolean; painted: boolean; live: boolean }): { setLive(on: boolean): void; dispose(): void } | null;
export function KeyModel(p: { id: string; painted: boolean; live?: boolean }): JSX.Element;   // live 默认 true
// steps.ts
export function preload(page: Page, keys: string[], seen?: string[]): Promise<void>;   // 打开页面前写好存档
```

| 钥匙 | 匙柄 | 匙齿 | 记忆 |
|---|---|---|---|
| `record-shop-key` | 小唱片（不变） | 长短不一，像电平表（不变） | 不变 |
| `bookshop-key`　书店的钥匙 / The bookshop key | 一本摊开的小书，黄铜书脊，象牙白书页微微拱起 | 四级台阶，像索引标签 | 匙柄是一本摊开的小书，两页都空着。有人拿它当过书签，夹在读不下去、又不想放下的地方。 |
| `screening-room-key`　放映室的钥匙 / The screening room key | 一只小胶片盘，五个圆孔，边上露出一圈深色胶片 | 五个等距方齿，像输片齿轮 | 匙柄是一只小胶片盘，有五个孔。对着光转一转，像有什么就要开始了。 |

- [ ] **Step 1: 写失败的测试**　原有三条测试改成对 `KEYS` 逐个运行，再加：

```ts
test('每把钥匙都有模型', () => expect(content.keys.map((k) => k.id).filter((id) => !key.KEYS.includes(id))).toEqual([]));
test('三把钥匙的形状各不相同', () => {
  const shape = (id: string) => { const out: string[] = []; key.buildKeyScene(id).model.traverse((o) => { if (o instanceof THREE.Mesh) out.push(o.geometry.type); }); return out.sort().join(); };
  expect(new Set(key.KEYS.map(shape)).size).toBe(3);
});
// map.spec.ts
test('手机上三把钥匙都画得出来，只有选中的那把在动', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preload(page, ['record-shop-key', 'bookshop-key', 'screening-room-key']);
  await page.goto('/?place=record-shop&lang=zh'); await btn(page, '菜单').click(); await btn(page, '道具栏').click();
  const items = page.getByTestId('items');
  await expect(items.locator('canvas[data-ready]')).toHaveCount(3); await expect(items.locator('canvas[data-live]')).toHaveCount(1);
  await items.getByRole('button', { name: '书店的钥匙' }).click(); await expect(items).toContainText('两页都空着');
});
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/key.test.ts`；`npm run e2e -- map`
- [ ] **Step 3: 实现**　灯光、背景布、匙杆和领圈共用，各把钥匙只画自己的匙柄和匙齿。没选中的钥匙画一帧就停；尺寸、油画开关变化或被拖动时再画。选中的才循环，并带 `data-live`。
- [ ] **Step 4: 运行，确认通过**　`npm test && npm run e2e -- map`；三把钥匙各截一张图看过。
- [ ] **Step 5: 提交**　`feat: a different key for each room`

---

### Task 3: 房间外壳与封面

**Files:**
- Create: `src/rooms/shell.ts`、`src/rooms/covers.ts`
- Modify: `src/rooms/record-shop.ts`、`src/rooms/kit.ts`、`public/covers/README.txt`
- Test: `tests/unit/covers.test.ts`、`tests/unit/scene.ts`

**Interfaces:**
- Produces:

```ts
// shell.ts
export interface ShellSpec { x: number; z: number; h: number; wall: THREE.Material; floor: THREE.Material; ceiling: string; trim: THREE.Material; eastHoles?: THREE.Path[] }  // x、z 是半宽
export function buildShell(kit: Kit, s: ShellSpec): void;                          // 地面、天花板、四面墙、踢脚线、挂画线、横梁
export function buildDoor(kit: Kit, parent: THREE.Object3D, leaf: string, sill: THREE.Material): void;   // 带圆窗和高门槛的门
// covers.ts
export function fit(imageW: number, imageH: number, aspect: number): { repeat: [number, number]; offset: [number, number] };
export interface Paper { paper: string; tint: string; ink: string }
export function cover(kit: Kit, parent: THREE.Object3D, work: Work, size: { w: number; h: number }, paper: Paper, edge: THREE.Material): THREE.Mesh;
```

- [ ] **Step 1: 写失败的测试**

```ts
test('比例一致时整张都用上', () => expect(fit(800, 800, 1)).toEqual({ repeat: [1, 1], offset: [0, 0] }));
test('太宽的图裁掉左右', () => expect(fit(1200, 600, 1)).toEqual({ repeat: [0.5, 1], offset: [0.25, 0] }));
test('太高的图裁掉上下', () => expect(fit(600, 1200, 1)).toEqual({ repeat: [1, 0.5], offset: [0, 0.25] }));
```

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/covers.test.ts`
- [ ] **Step 3: 给唱片店留一份底**　在 `tests/unit/scene.ts` 加 `fingerprint(scene): string`（每个网格的几何体类型、顶点数、四舍五入到 1e-4 的世界矩阵，排序后取 SHA-256）。改动前算出唱片店的值，暂存在工作区，不提交。
- [ ] **Step 4: 实现**　从 `record-shop.ts` 搬出外壳、门和纸套，唱片店改用它们。真图经 `fit` 裁切。占位封面同时写中文标题和英文标题，两者相同时只写一遍；唱片店因此保持原样。`public/covers/README.txt` 写明尺寸：唱片 1:1，书 2:3，海报 27:40，以及全部 12 个文件名。
- [ ] **Step 5: 核对唱片店没有变**　`fingerprint` 与 Step 3 的值相等；开启减少动态效果，改动前后四个朝向各截一张图，逐像素相同。
- [ ] **Step 6: 运行，确认通过**　`npm test && npm run e2e -- shop`
- [ ] **Step 7: 提交**　`refactor: share the room shell and the covers`

---

### Task 4: 书店的文案

**Files:**
- Create: `content/talks/bookshop.yaml`、`content/works/book-{1-the-trial,2-vipers-tangle,3-crime-and-punishment,4-tractatus}.yaml`
- Modify: `content/{keepers,places,ui}.yaml`（书店仍是 `open: false`）
- Test: `tests/unit/content.test.ts`、`tests/unit/game.test.ts`

**Interfaces:**
- Produces: 机器人 `index`；对话 `bookshop:{keeper,ledger,shelf,window,ladder,coat,greenlamp,redlamp,door,lit}`；朝向名 `bookshop.{north,east,south,west}`；`browse: shelf`。

**索引的声音**：公文腔，一丝不苟，每本书都是一份供词，左手“已阅”章，右手“存疑”章。它不热情，但从不敷衍。样句：

> **索引**　姓名？……不写也可以。本店收过很多不写名字的东西。
> **索引**　《审判》。被告：K。案由：未填。不是我漏填，是送来时就没有。
> **索引**　这一本我没有登记。证人把能说的都说了，然后停下来。我不知道该盖哪一个章。

| 对话 | 必须写到的 |
|---|---|
| `keeper` | `start` 进门；`whose` 店主是谁：登记簿第一页签的是“店主”，笔迹“待辨认”；`stamps` 两只手的章；`four` 为什么是这四本：都是供词，只是交给的人不同；`hint`（需要 `stuck: bookshop`，选项“你有没有见过一把钥匙？”）：它只管书，但有一本空着没登记，点名《逻辑哲学论》和最后一页；`after`（需要 `hasKey`）：终于在那一栏盖了章，盖的是空白章 |
| `ledger` | 一栏一栏都是供词，唯独《逻辑哲学论》那栏是空的。你写“口”字从来不封口，这本簿子上也是（只由“审判”起疑，不下结论） |
| `shelf` | 没有上墙的书放在这里，现在是空的 |
| `window` | 三扇窄窗，像三本书的书脊；水往后走 |
| `ladder` | 梯子上下都有搭扣，扣死在书架上 |
| `coat` | 挂着一件外套，袖长正合适，口袋里只有一个钥匙形状的磨痕；没有风，它却斜着挂 |
| `work:the-trial` | “审判”和“逻辑思维”意见不合 |
| `work:vipers-tangle` | 恨写得越长，越像在等人回信 |
| `work:crime-and-punishment` | 罪很短，罚很长；“走路”“失眠”开口 |
| `work:tractatus` | `start` → `first`（从头读：编号像楼梯）、`last`（翻到最后一页）。通往 `last` 的选项需要 `lacksKey`，页缝里夹着钥匙，给 `bookshop-key`；拿过以后换成通往 `empty` 的选项（需要 `hasKey`），纸上还留着钥匙的压痕。不要求先看登记簿 |
| `lit` | 一句旁白，一句内心独白 |

- [ ] **Step 1: 写失败的测试**

```ts
const rooms = ['record-shop', 'bookshop'];                           // Task 6 加 'screening-room'
const paths = (t: Talk, from = 'start'): Set<string>              // 不看 needs，从 from 出发能到的节点
const seenAll = (c: Content): Progress                             // 所有对话都看过、一把钥匙也没有
const reachable = (c: Content, p: Progress): Choice[]              // 每个对话从 start 出发，只走 meets() 为真的选项，收集途中能选的全部选项
const things = (room: string): string[]                            // 房间的对话，去掉 keeper、door、lit、greenlamp、redlamp
describe.each(rooms)('%s 的文案', (room) => {
  const key = c.places.find((p) => p.id === room)!.key!;
  test('机器人的每段话都走得到', () => { const t = c.talks[`${room}:keeper`]!; expect(Object.keys(t).filter((n) => !paths(t).has(n))).toEqual([]); });
  test('卡住时能问钥匙', () => expect(c.talks[`${room}:keeper`]!.start!.choices.find((o) => o.needs?.stuck === room)).toMatchObject({ zh: '“你有没有见过一把钥匙？”' }));
  test('钥匙拿得到，拿过以后就再也走不到那个选项', () => {
    const p = seenAll(c), giving = (q: Progress) => reachable(c, q).filter((o) => o.gives === key);
    expect(giving(p).length).toBeGreaterThan(0); expect(giving(takeKey(p, key))).toEqual([]);
  });
  test('至少三件普通物品', () => expect(things(room).length).toBeGreaterThanOrEqual(3));
  test('重点位刚好放满', () => expect(c.works.filter((w) => w.room === room && w.featured)).toHaveLength(c.places.find((p) => p.id === room)!.slots));
});
test('索引的提示说得明白', () => { const t = JSON.stringify(c.talks['bookshop:keeper']!.hint); expect(t).toContain('逻辑哲学论'); expect(t).toContain('最后一页'); });
// game.test.ts，用真实内容、书店设为开放：从 work:tractatus 走 last 拿钥匙；再翻一次，选项里没有 gives，keys 长度仍是 1，panel 没有再变成 'key'
```

`validate.ts` 加一条规则：每个节点至少有一个不带 `needs` 的选项，否则报 `没有总能选的选项`，免得访客卡在一句话里；`validate.test.ts` 写对应的失败用例。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/content.test.ts tests/unit/game.test.ts tests/unit/validate.test.ts`
- [ ] **Step 3: 写文案**　先查资料核对《罪与罚》那一行。每件藏品 4～6 句，至少两个声音。`note` 是简览版的一句话，不用第一人称写经历。
- [ ] **Step 4: 运行，确认通过**　`npm test`
- [ ] **Step 5: 通读一遍**　对照“作品事实”和 Global Constraints，中英分别读；把改掉的问题记进工作记录。
- [ ] **Step 6: 提交**　`feat: bookshop talk`

---

### Task 5: 书店的场景与索引

**Files:**
- Create: `src/rooms/bookshop.ts`、`src/rooms/catalogue.ts`
- Modify: `src/rooms/index.ts`、`content/places.yaml`（`open: true`）
- Test: `tests/unit/rooms.test.ts`（由 `record-shop.test.ts` 改成对每间房运行）、`tests/e2e/bookshop.spec.ts`、`tests/e2e/map.spec.ts`

**Interfaces:**
- Consumes: `buildShell`、`buildDoor`、`cover`（Task 3），`buildChassis`
- Produces: `buildBookshop(works: Work[]): Room`；`buildCatalogue(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void }`

**画面**：深蓝墙，胡桃木，灯罩黄铜。尺寸同唱片店（半宽 3.6 × 3.4，高 3.1）。

| 朝向 | 内容 |
|---|---|
| 北 | 长桌，桌面有凹槽卡着墨水瓶；摊开的登记簿 `ledger`；索引站在桌前；背后整墙书脊，每层有铜防滑栏 |
| 东 | 三扇窄长窗 `window`，外面是 `kit.sea`；搭扣锁住的木梯 `ladder`；绿灯 |
| 南 | 门；衣钩上斜挂的外套 `coat` |
| 西 | 四本书封面朝外，立在带防滑栏的窄架上（书 0.56 × 0.84，间距 0.98）；下面是书架 `shelf`；红灯 |

**索引**：三足底盘，橡木卡片柜身体，3 列 4 行小抽屉配黄铜拉手，说话时有一只抽屉滑进滑出，露出卡片；头是抽屉上那种黄铜标签框，框里两只眼睛，像读字一样从左往右移，读完一行回头；两只手是圆章和方章，说话时交替盖下。

- [ ] **Step 1: 写失败的测试**　`rooms.test.ts` 对 `['record-shop', 'bookshop']` 逐个运行原有六条，再加两条。`coverCorners(room, aspect, fov)` 把相机放在 `views[3]`，返回每件藏品封面四角的屏幕坐标（-1～1）；`at(id)` 返回 `<place>:<id>` 热点的世界坐标。

```ts
test('西墙的藏品在手机和电脑上都完整入镜', () => {          // 展示墙的 View 是 views[3]
  for (const [aspect, fov] of [[0.95, 68], [1.6, 58]] as const) for (const corner of coverCorners(room, aspect, fov)) {
    expect(Math.abs(corner.x)).toBeLessThan(0.98); expect(Math.abs(corner.y)).toBeLessThan(0.98);
  }
});
test('红灯在西，绿灯在东', () => { expect(at('redlamp').x).toBeLessThan(-3); expect(at('greenlamp').x).toBeGreaterThan(3); });
```

`bookshop.spec.ts`：从地图进书店，索引先开口；翻《逻辑哲学论》到最后一页拿到“书店的钥匙”，弹窗出现；地图上书店显示“已点亮”；重新进书店再翻，没有弹窗。`map.spec.ts` 的“没开放的房间进不去”改用工作室。

- [ ] **Step 2: 运行，确认失败**　`npx vitest run tests/unit/rooms.test.ts`；`npm run e2e -- bookshop`
- [ ] **Step 3: 实现**
- [ ] **Step 4: 看画面**　1440×900、390×844、812×375 各四个朝向截图；检查遮挡、可读性、油画锯齿、索引和爵士是否一眼可分，有问题就改到好。
- [ ] **Step 5: 运行，确认通过**　`npm test && npm run e2e`
- [ ] **Step 6: 提交**　`feat: bookshop and Index`

---

### Task 6: 放映室的文案

**Files:**
- Create: `content/talks/screening-room.yaml`、`content/works/film-{1-tatami-galaxy,2-patlabor-2,3-sonny-boy,4-terrorizers,5-yi-yi}.yaml`
- Modify: `content/{keepers,places,ui}.yaml`（仍是 `open: false`）、`tests/unit/content.test.ts`、`tests/unit/game.test.ts`

**Interfaces:**
- Produces: 机器人 `twenty-four`；对话 `screening-room:{keeper,screen,seats,can,cabinet,tickets,greenlamp,redlamp,door,lit}`；朝向名同上；`browse: cabinet`。

**二十四的声音**：轻，慢，只用现在时，怕“结束”这个词；偶尔在句子中间停一格。它坚持银幕是窗，而画面也真的站在它这边：银幕上是往后流的海，它的镜头却没有亮。这一点只由“平衡感”觉得不对，不解释。样句：

> **二十四**　请坐。外面正起风。
> **二十四**　那不是银幕，是窗。银幕上的东西会结束。
> **二十四**　那一卷还没拍完。盒子每天都重一点。

| 对话 | 必须写到的 |
|---|---|
| `keeper` | `start` 进门；`window` 银幕是窗；`whose` 店主总坐同一个座位，每次都说“看完就走”；`five` 墙上这五部：它们在演完以后还继续；`can`（需要 `seen: screening-room:can`、`lacksKey`，“没贴标签的那盒是什么？”）→ `unfinished` 还没拍完 → `open` 请它打开：没有胶片，只有一把钥匙，给 `screening-room-key`；`hint`（需要 `stuck`）：有一盒它从来不放 → 直接接到 `unfinished`；`after`（需要 `hasKey`）：空盒子还留着，因为“还没拍完” |
| `screen` | 海在往后流，放映机没有转 |
| `seats` | 座椅拧死在地上；只有一把的绒面磨平了，坐下去正好 |
| `can` | 没贴标签的胶片盒，盖子拧不开，比看上去重；引向二十四 |
| `cabinet` | 胶片柜，每盒都用皮带扣住；现在没有别的片子 |
| `tickets` | 一盒票根，全是同一个座位，撕口全朝一个方向 |
| `work:tatami-galaxy` | “如果当初”最起劲，“绕路”不同意 |
| `work:patlabor-2` | “审判”“失眠”：安静的城市为什么让人不安 |
| `work:sonny-boy` | “内陆帝国”“独处”：漂着，也可以不急着回去 |
| `work:terrorizers` | “拆解”“逻辑思维”：每一段都说得通，合起来却不成立 |
| `work:yi-yi` | “快门”主讲：替别人看他们看不到的那一半；最后一句留给“留白” |
| `lit` | 一句旁白，一句内心独白 |

- [ ] **Step 1: 写失败的测试**　`rooms` 加入 `'screening-room'`，再加：

```ts
test('问二十四钥匙，不必先看过胶片盒也能拿到', () => { const t = c.talks['screening-room:keeper']!; expect([...paths(t, 'hint')].some((n) => t[n]!.choices.some((o) => o.gives === 'screening-room-key'))).toBe(true); });
test('看过胶片盒才会问起它，拿到钥匙后不再问', () => {
  const asks = (p: Progress) => c.talks['screening-room:keeper']!.start!.choices.some((o) => o.go === 'can' && meets(c, p, o.needs));
  const seen = markSeen(fresh(), 'screening-room:can');
  expect([asks(fresh()), asks(seen), asks(takeKey(seen, 'screening-room-key'))]).toEqual([false, true, false]);
});
test('至少 16 个技能开口', () => expect(c.skills.filter((s) => speakers(c).has(s.id)).length).toBeGreaterThanOrEqual(16));
```

- [ ] **Step 2: 运行，确认失败**　`npm test`
- [ ] **Step 3: 写文案**　要求同 Task 4。
- [ ] **Step 4: 运行，确认通过**　`npm test`
- [ ] **Step 5: 通读一遍**　同 Task 4 Step 5。
- [ ] **Step 6: 提交**　`feat: screening room talk`

---

### Task 7: 放映室的场景与二十四

**Files:**
- Create: `src/rooms/screening-room.ts`、`src/rooms/twenty-four.ts`
- Modify: `src/rooms/index.ts`、`content/places.yaml`（`open: true`）
- Test: `tests/unit/rooms.test.ts`、`tests/e2e/screening-room.spec.ts`

**Interfaces:**
- Produces: `buildScreeningRoom(works: Work[]): Room`；`buildTwentyFour(kit: Kit, parent: THREE.Object3D): { update(t: number, mood: Mood): void }`

**画面**：酒红墙布，黑木，座椅暗红；比另两间暗，主光来自银幕。没有窗，和岸边看到的外观一致。

| 朝向 | 内容 |
|---|---|
| 北 | 银幕 `screen`（`kit.sea`，黑框，两侧帷幕）；前景一排四把折叠座椅 `seats`，其中一把绒面更浅；二十四站在左前方，侧身对着银幕 |
| 东 | 胶片柜 `cabinet`，铁盒一格一格用皮带扣住；柜顶单独放着没标签的那盒 `can`；绿灯 |
| 南 | 门；票根盒 `tickets` |
| 西 | 五张海报 0.72 × 1.07，间距 1.02，带画框和射灯；红灯。机位后退到 x = 0.9，五张才能在手机上完整入镜 |

**二十四**：三足底盘，横放的黑色放映机身，正面一支长镜头就是脸，镜头里的光圈叶片开合当作眨眼；两只胶片盘竖在头顶后方，像耳朵，平时不转，说话时才慢慢转；一只细手提着领位员的小手电。

- [ ] **Step 1: 写失败的测试**　`rooms.test.ts` 加入 `'screening-room'`。`screening-room.spec.ts`：看过胶片盒后向二十四问起，拿到“放映室的钥匙”，地图点亮；另一条不看胶片盒，看过三件东西后问“你有没有见过一把钥匙？”，也能拿到；以及：

```ts
test('载入途中换房间，停在后进的那间', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/bookshop-.*\.js/, async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
  await openMap(page); await page.getByRole('button', { name: /书店/ }).click(); await btn(page, '地图').click(); await page.getByRole('button', { name: /放映室/ }).click();
  await page.getByTestId('near').getByRole('button', { name: '二十四' }).waitFor(); await page.waitForTimeout(1800);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('放映室'); await expect(page.getByTestId('near').getByRole('button', { name: '二十四' })).toBeVisible(); expect(errors).toEqual([]);
});
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现**
- [ ] **Step 4: 看画面**　同 Task 5 Step 4，另外确认房间虽暗，座椅、胶片盒和五张海报仍看得清。
- [ ] **Step 5: 运行，确认通过**　`npm test && npm run e2e`
- [ ] **Step 6: 提交**　`feat: screening room and Twenty-Four`

---

### Task 8: 全程、性能与说明

**Files:**
- Modify: `tests/e2e/{playthrough,a11y}.spec.ts`、`scripts/measure.mjs`、`README.md`

- [ ] **Step 1: 写测试**　`playthrough` 改为中英各一遍：醒来 → 放映室 → 书店 → 唱片店，每间都看完重点藏品、拿到钥匙；最后地图上三间都“已点亮”，道具栏三把钥匙、一个空位；重开页面后仍在；全程没有控制台错误。`a11y` 加书店和放映室各一条，检查方式同唱片店。
- [ ] **Step 2: 运行**　`npm run e2e`。预期全部通过；不通过就修代码，不放宽测试。
- [ ] **Step 3: 测性能**　`measure.mjs` 接受地点参数：`node scripts/measure.mjs bookshop`，每次约 1 分钟；另加一项道具栏三把钥匙打开时的帧时间。两间房 1280×720 和 1600×1000@2x 平均都不超过 16 毫秒；超过就减灯光或合并几何体。
- [ ] **Step 4: 查体积**　`npm run build && node scripts/check-size.mjs`，首屏不超过 500 KB，两间房各自成块。
- [ ] **Step 5: 更新 `README.md`**　当前期数、加书和加电影的步骤、封面尺寸、`by` 的两种写法、`browse`、`needs` 的新条件、新的帧时间。真手机没测就继续写“未测”。
- [ ] **Step 6: 提交**　`feat: finish phase two`
- [ ] **Step 7: 全分支复查**　由一个没参与实现的审阅者看整个分支，重点核对 Review Focus、剧透、作品事实和英文语气；修完后再交给用户逛。

## 需要用户提供

都不耽误开工，没有就用占位。

- 九张封面或海报，四本书 2:3，五部影片 27:40；唱片店的三张也还缺。
- 每件作品一两句自己的话。有了就写进对应对话，替换掉只写气质的句子。
- 《漂流少年》按 2021 年的动画 Sonny Boy 写，如果指的是别的作品请说明。
