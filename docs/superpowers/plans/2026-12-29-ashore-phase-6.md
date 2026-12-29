# 靠岸 第 6 期（博客版：骨架、首页、两间房、文章）Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `npm run build` 除了游戏，再生成一套能单独打开、单独分享的网页“靠岸”：剖开的岛做首页，八间房各一页（唱片店、放映室有自己的样子，其余六间先用朴素版式），加上文章和关于我，中英各一套。

**Architecture:** 一个 Vite 插件在构建时用 `runnerImport` 载入 Preact 写的页面，渲染成 HTML，写进 `dist/ashore/`；开发时由中间件现渲染。页面在浏览器里不再运行 Preact，只加载一个很小的脚本，给已有的 HTML 加上挑选、放曲子、放字幕。内容仍然只有 `content/` 一份。

**Tech Stack:** 与前几期相同（TypeScript strict、Vite 8.4.6、Preact 11.3.0、yaml、zod、Vitest、Playwright、axe）。新增两个只在构建时用的依赖：`preact-render-to-string` 6.8.4、`markdown-it` 15.2.2。

**Spec:** [2026-12-29-ashore-design.md](../specs/2026-12-29-ashore-design.md)（版本 2）。示意图在 `docs/superpowers/specs/ashore/`，只管版式和气氛。

## Global Constraints

- 在分支 `ashore` 上做，**不合并、不推送 `main`**（推送就会公开）。做完在本机给用户看。
- 每条文字都有 `zh` 和 `en`，英文按语气重写。中文界面里外文作品名照旧。
- 新写的文字不提船、航行、船长室、动力室、钥匙。瓶子和对话照原文，不改字。
- 走廊、动力室、船长室不出现，也不暗示还有别的房间。
- 用户的经历只写已有内容里写过的。名字只从 `me.yaml` 取。
- 每页脚本 gzip 后 ≤40 KB，不含 three；首页图片合计 ≤900 KB；房间页首屏图片 ≤500 KB；其余图片 `loading="lazy"`。限速 4 Mbps 时 2 秒内看得见字。
- 390 到 1920 宽不横向溢出；键盘走得完；WCAG AA；“减少动态效果”打开时不滑、不转、不一句句出，全部直接显示。
- 关掉 JavaScript 时内容一件不少。
- 字压在自己的底色上，不直接压在画上。画面里的字只用英文。
- 运行时不请求任何第三方；放在 `/Personal-Homepage/` 下必须正常，所以站内链接一律相对。
- 游戏的行为和首屏大小不变：新内容不能进游戏的脚本。

## Review Focus

1. 朋友发来的链接里 `#编号` 打错了，或那件作品已经删了：停在第一件，不空白、不报错。（Task 4）
2. 手机上在挑选里点了一件，细看在屏幕外面：自动滚到细看，不让人以为没反应。（Task 4）
3. 用户写新文章时常犯的错：引用外站图片、图片没放进去、中英两份标题不一样、忘了日期。构建报错并指出文件；正文里的 HTML 按字面显示。（Task 2、Task 8）
4. 唱片加到 20 张、名字很长、没有作者或外链、封面不是正方形：不溢出、不裁封面、每件都点得到。（Task 4、6、7）
5. 浏览器不让读存档、存档是坏的、曲子加载不了：首页照常，没有灯；曲子放不出来时说一句，不是按了没反应。（Task 4、Task 5）

## 已经试过的事

在临时文件夹里用同样的版本跑通，照着写就行：

- `config()` 里给 `build.rolldownOptions.input` 加第二个入口（插件只加 `ashore`，`main: 'index.html'` 写在 `vite.config.ts`）；`generateBundle` 里 `runnerImport('/src/…tsx', { root, configFile: false, plugins: [contentPlugin(…)] })` 能载入 TSX、`virtual:` 模块和 markdown-it，再用 `emitFile` 写出 HTML。
- 两个入口共用的样式会被拆成单独的 CSS 文件，**只看入口自己的 `viteMetadata.importedCss` 会漏**，要顺着 `chunk.imports` 递归收集，被引用的在前。
- 开发时 `server.ssrLoadModule` 加 `server.transformIndexHtml`；内容文件改了以后，现有的 `moduleGraph.invalidateModule` 已经够让它重新渲染。
- `vite preview` 认得目录网址；`runnerImport` 里 `import.meta.env.BASE_URL` 是 `/`，页面组件不能用它拼路径，所以不能直接用 `Letter` 组件，只用其中的 `blocks()`。

## 文件结构

| 路径 | 职责 |
|---|---|
| `content/ashore.yaml`（新） | 靠岸自己的界面文字 |
| `content/posts/`（新，只放 `README.txt`）、`public/posts/README.txt`（新） | 以后的长文章和配图 |
| `src/content/{types,validate,plugin}.ts` | `Site`、`Post`；编号不重复；`virtual:site` |
| `src/ashore/plugin.ts` | 构建时写出网页，开发时现渲染 |
| `src/ashore/routes.ts` | 每一页的路径、相对前缀 |
| `src/ashore/{rooms,articles}.ts` | 从内容里算出：八间房、件数、那段对话、文章次序、和哪间房有关 |
| `src/ashore/pages.tsx`、`Document.tsx` | 全部页面的清单；`<head>`、顶栏、页尾 |
| `src/ashore/{Home,Room,RecordShop,ScreeningRoom,Writing,About}.tsx` | 各页 |
| `src/ashore/client.ts`、`client/{picker,tracks,subtitles,home,filter}.ts` | 浏览器里的脚本，不引用 Preact 组件和内容 |
| `src/ashore/styles/*.css` | `base`、`home`、`room`、`record-shop`、`screening-room`、`writing` |
| `src/rooms/papers.ts`（新） | 占位封面的颜色，游戏和靠岸共用；不引用 three |
| `scripts/ashore-pictures.mjs`（新）→ `public/ashore/img/` | 从游戏里截房间画面 |
| `tests/unit/ashore-*.test.ts`、`tests/e2e/ashore.spec.ts`（新） | 测试 |

测试约定：单元测试用 `tests/unit/fixture.ts` 的 `files()` 或真实的 `content/`；端到端测试走 `http://localhost:5191/ashore/`。同一时间只跑一个 Playwright。

---

### Task 1: 生成网页的骨架

**Files:**
- Create: `src/ashore/{plugin,routes,pages,Document,entry,client}.ts(x)`、`src/ashore/styles/base.css`、`content/ashore.yaml`、`tests/unit/ashore-routes.test.ts`、`tests/e2e/ashore.spec.ts`
- Modify: `package.json`、`vite.config.ts`、`src/content/{types,validate,plugin}.ts`、`src/virtual.d.ts`、`tests/unit/{fixture,plugin.test}.ts`、`tests/e2e/publish.spec.ts`、`scripts/check-size.mjs`

**Interfaces — Produces:**

```ts
// src/content/types.ts
export interface Site extends Content { /** ashore only */ copy: Record<string, Text> }      // Task 2 adds posts
// src/content/validate.ts — Result.content 的类型改成 Site
// src/content/plugin.ts
export function contentPlugin(root?: string, quiet?: boolean): Plugin   // virtual:content 不含 copy；virtual:site 是全部；quiet 不打印提醒
// src/ashore/routes.ts
export type Route = { kind: 'home' | 'writing' | 'about' } | { kind: 'room' | 'article'; id: string };
export const pathOf: (r: Route, lang: Lang) => string;     // 'ashore/en/record-shop/'
export const rootOf: (path: string) => string;             // '../../../'
// src/ashore/Document.tsx
export interface View { site: Site; lang: Lang; route: Route; root: string }
export interface Head { title: string; description: string; /** 'ashore/img/x.jpg' */ picture: string; draft?: boolean }
export interface Assets { css: string[]; js: string; preload: string[] }     // 相对站点根
export const word: (v: View, key: string) => string;        // copy 里没有就抛错，构建失败
export const link: (v: View, r: Route, hash?: string) => string;
export function Document(p: { view: View; head: Head; assets: Assets; address: string; children: ComponentChildren }): VNode;
// src/ashore/pages.tsx
export interface Page { path: string; render(assets: Assets): string }
export function pages(site: Site, address: string): Page[];
// src/ashore/plugin.ts
export function ashorePlugin(address: string, contentRoot?: string): Plugin;
```

- [ ] **Step 1: 建分支，装依赖。** `git switch -c ashore`；`npm i -D preact-render-to-string@6.8.4 markdown-it@15.2.2`（自带类型）。先提交设计文档、示意图和这份计划（不含 `.claude/`）：`docs: ashore, the island as a set of pages`
- [ ] **Step 2: 写会失败的单元测试**

```ts
test('路径：中文在 ashore/，英文在 ashore/en/，前缀正好退回根目录', () => {
  expect(pathOf({ kind: 'home' }, 'zh')).toBe('ashore/'); expect(pathOf({ kind: 'home' }, 'en')).toBe('ashore/en/');
  expect(pathOf({ kind: 'room', id: 'arcade' }, 'en')).toBe('ashore/en/arcade/'); expect(pathOf({ kind: 'article', id: 'loop' }, 'zh')).toBe('ashore/writing/loop/');
  expect(rootOf('ashore/')).toBe('../'); expect(rootOf('ashore/en/writing/loop/')).toBe('../../../../');
});
test('每页都有标题、说明、预览图、正网址，两种语言互相标明', () => {
  for (const p of all) {                                  // all = pages(真实内容, 'https://x.test/')
    const html = p.render(assets);
    expect(html).toMatch(/^<!doctype html><html lang="(zh-CN|en)"/i);
    for (const s of [/<title>[^<]+<\/title>/, /name="description" content="[^"]+"/, /og:image" content="https:\/\/x\.test\/ashore\/img\/[a-z-]+\.jpg"/, `rel="canonical" href="https://x.test/${p.path}"`, 'hreflang="zh-CN"', 'hreflang="en"', 'hreflang="x-default"']) expect(html, p.path).toMatch(s);
  }
  expect(new Set(all.map((p) => p.render(assets).match(/<title>(.*?)</)![1])).size).toBe(all.length);
});
test('缺了文字就报错，不把编号印出来', () => { expect(() => word(view, 'no-such')).toThrow(/ashore\.yaml.*no-such/); });
```

  另在 `plugin.test.ts` 加：`virtual:content` 的输出里没有 `copy`，`virtual:site` 里有。在 `content.test.ts` 加：`content/ashore.yaml` 全文不匹配 `/船|航行|动力室|钥匙|\bship|\bsail|\bboat|captain|engine room|\bkeys?\b/i`。

- [ ] **Step 3: 运行，确认失败** — `npx vitest run tests/unit/ashore-routes.test.ts tests/unit/plugin.test.ts`，Expected: FAIL，找不到 `src/ashore/routes.ts`
- [ ] **Step 4: 实现。** `entry.tsx` 只做一件事：`import site from 'virtual:site'; export const build = (address: string) => pages(site, address)`。`Document` 用 `renderToString` 渲染整个 `<html>`，前面加 `<!doctype html>`。首页先只有名字和一句话。`SITE` 常量留在 `vite.config.ts`，传给插件。开发时 `/ashore/…` 少了末尾斜杠就跳转到带斜杠的。`content/ashore.yaml` 先放这些：

| 键 | zh | en |
|---|---|---|
| `title` | 靠岸 | Ashore |
| `tagline` | 唱片、书、电影，和没写完的话 | Records, books, films, and a few things left unfinished |
| `writing` / `about` | 文章 / 关于我 | Writing / About me |
| `island` | 去岛上 | To the island |
| `menu` / `skip` | 菜单 / 跳到正文 | Menu / Skip to content |
| `other` | English | 中文 |

- [ ] **Step 5: 写端到端测试**

```ts
test('不用脚本也打得开，换语言停在同一页，去岛上是标题页', …)   // javaScriptEnabled: false；/ashore/ 和 /ashore/en/ 的 h1；点 English → /ashore/en/；“去岛上”的 href 解析后是 /?lang=zh
test('/ashore/ 的脚本不含 three，也不含内容', …)              // 收集请求到的 .js，文本里没有 'WebGLRenderer'、没有 'koibito-e'
```

  `publish.spec.ts` 的小服务器：路径以 `/` 结尾就补 `index.html`。原来的断言全部保留。

- [ ] **Step 6: `check-size.mjs`** 再查 `dist/ashore/index.html`：把它的 `script` 和 `modulepreload` 加起来，超过 40 KB 就以 1 退出；游戏那一项照旧。
- [ ] **Step 7: 全部通过** — `npm test`、`npm run build`、`node scripts/check-size.mjs`、`npx playwright test ashore publish`。Expected: 全过，游戏首屏仍约 179 KB。再开 `npm run dev`，改 `content/ashore.yaml` 的一句话，刷新 `/ashore/` 看到新的，改回去。
- [ ] **Step 8: Commit** — `feat: the build also writes plain pages, one per language`

### Task 2: 从内容里算出房间和文章

**Files:**
- Create: `src/ashore/{rooms,articles}.ts`、`src/rooms/papers.ts`、`content/posts/README.txt`、`public/posts/README.txt`、`tests/unit/ashore-{rooms,articles}.test.ts`
- Modify: `src/content/{types,validate,plugin}.ts`、`content/thoughts/01-again.yaml`、`src/rooms/{record-shop,bookshop,screening-room,workshop,arcade,anime-room,contemplation,covers}.ts`（颜色改从 `papers.ts` 取）、`tests/unit/content.test.ts:196`、`content/ashore.yaml`

**Interfaces — Produces:**

```ts
// src/content/types.ts
export interface Post { id: string; title: Text; date: string; image?: string; body: Partial<Text> }     // Site 加 posts: Post[]
// src/ashore/rooms.ts
export interface RoomInfo { place: Place; keeper: Keeper; /** 它在 keeper.start 里的第一句 */ hello: Line; works: Work[]; shelf: ShelfEntry[]; tracks: Track[]; related: Article[] }
export function rooms(site: Site): RoomInfo[];                    // 先地上四间，再按 over 对应的地下四间
export function count(r: RoomInfo, lang: Lang, site: Site): string;   // “3 张”“1 record”
export function byline(w: Work, lang: Lang): string;              // 作者和年份；作者里一个字母、数字、汉字都没有就不算作者
export function passages(site: Site, w: Work): Line[][];          // 一般只有 start；项目是 start、how、state 里有的那几段
export function paperOf(site: Site, w: Work): Colours;                 // 墙上的按次序取，和游戏里那一面相同；没上墙的接着往下轮
// src/rooms/papers.ts
export interface Colours { paper: string; tint: string; ink: string; grid?: string }     // covers.ts 的 Paper 改成在它上面加 sketch
export const PAPERS: Record<string /* `${room}:${wall}` */, Colours[]>;
// src/ashore/articles.ts
export type Kind = 'bottle' | 'thought' | 'paper' | 'post';
export interface Article { id: string; kind: Kind; title: Text; date?: string; body: Partial<Text>; image?: string; draft?: boolean; soot?: boolean; room?: string }
export function articles(site: Site): Article[];                  // 已排好
export function dateKey(date?: string): [number, number, number] | null;
export function introduction(site: Site): Bottle[];               // introduction、rest 里还在的
```

- [ ] **Step 1: 写会失败的测试**

```ts
test('日期认得出多少就用多少', () => {
  expect(['2027-01-15', '2026.10', '2026年10月3日', '2025', '2026 年秋天', '2026-13', '去年', undefined].map(dateKey))
    .toEqual([[2027, 1, 15], [2026, 10, 0], [2026, 10, 3], [2025, 0, 0], [2026, 0, 0], [2026, 0, 0], null, null]);
});
test('有日期的在前，新的在上；没日期的先瓶子再短文，各自倒着排', …)
  // fixture 加瓶子 2026.10、2026，文章 2027-01-15，论文 year 2026，两只没日期的瓶子、两篇没日期的短文；断言整个 id 顺序
test('自我介绍和写给捡到的人不在列表里；真实内容里确实有这三只', …)
test('瓶子和哪间房有关，由它什么时候漂来推出', …)
  // 真实内容：loop→record-shop，heads→workshop（seen: work:…），car→workshop（hasItem），kotori→anime-room，three-records→record-shop（wall），lately→undefined；论文和短文→contemplation
test('八间房，上下对齐', () => { expect(rooms(site).map((r) => r.place.id)).toEqual(['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room']); });
test('每间房都有看店的第一句话，不超过 45 个汉字；作品先墙上后其余；颜色和游戏同一份', …)
test('作者写成“……”就当没有作者', …)
test('瓶子、短文、论文、文章的编号合在一起不能重复', …)       // 报错里有两个文件名
test('文章：格式错了指出文件', …)
  // 没有 --- 头；缺 date；文件名不是 <编号>.zh.md；中英两份 title/date/image 不同；image 或正文 ![](x.jpg) 在 public/posts/ 里找不到；正文图片是 http(s):// 或 //
test('游戏拿到的内容里没有文章', …)                            // virtual:content 不含 posts
```

- [ ] **Step 2: 运行，确认失败** — `npx vitest run tests/unit/ashore-rooms.test.ts tests/unit/ashore-articles.test.ts tests/unit/plugin.test.ts`，Expected: FAIL
- [ ] **Step 3: 实现。** `readContentDir` 遇到 `posts/*.md` 时交出 `{ meta, body }`（`---` 之间按 YAML 读），其余 `.md` 照旧是字符串。文章图片缺失是错误，不是提醒，因为正文里会留下一个破图。`rooms()` 取 `open` 且有 `key` 的地点。件数的写法放在 `ashore.yaml`，键是 `count-<kind>` 和 `count-track`，英文用 `{n} record|{n} records` 写单复数；论文写“{n} 篇论文 / {n} paper|{n} papers”。没有东西时 `count` 返回空字符串。`thoughts/01-again.yaml` 的 `id` 改成 `seen-again`，`content.test.ts:196` 的名单跟着改。
- [ ] **Step 4: 通过** — `npm test`，Expected: 全过，其中房间场景的旧测试不改一个字也过。
- [ ] **Step 5: Commit** — `feat: rooms and writing, worked out from the same content`

### Task 3: 房间画面

**Files:** Create: `scripts/ashore-pictures.mjs`、`public/ashore/img/*`、`tests/unit/ashore-pictures.test.ts`

**Interfaces — Produces:** `public/ashore/img/` 里：每间房 `<房间>.webp`（1600 宽，房间页的底图）、`<房间>-small.webp`（640 宽，首页）、`<房间>.jpg`（1200×630，预览图）；`sky.webp`、`sea.webp`（1600 宽，岸边画面）；`item-<编号>.webp`（四件东西，480 宽）；`home.jpg` 在 Task 5 生成。命令：`node scripts/ashore-pictures.mjs [rooms] [items] [home]`，不写就是全部。

- [ ] **Step 1: 写会失败的测试** — 对真实内容里 `rooms()` 的每一间断言三个文件都在；`<房间>-small.webp` 八张加 `sky`、`sea` 合计 ≤900 KB；每张 `<房间>.webp` ≤400 KB；每张 `.jpg` ≤300 KB；`items.yaml` 每件都有图。`npx vitest run tests/unit/ashore-pictures.test.ts`，Expected: FAIL，缺文件
- [ ] **Step 2: 写脚本。** 先看 `dist/` 在不在，没有就提示先 `npm run build`。用 `vite preview` 在 5197 端口开本地服务，Edge 无头，同时最多三页，`reducedMotion: 'reduce'`；用 `localStorage['offshore.v1']` 写入所有钥匙，免得画面里露出藏钥匙的地方；视口 2060×900，藏掉 `.stage` 里的按钮和标签，截 `.stage`。首页和预览图都用进门那一面；房间页底图里唱片店用按三次右方向键后的那一面，其余用进门那一面，岸边 `sky` 按一次、`sea` 不按。在页面里用 canvas 缩放并转成 webp（质量 0.8）。四件东西从道具栏的模型画布截。结束时列出文件和大小，自己开的进程自己关掉。目标一分钟以内。
- [ ] **Step 3: 运行并看图** — `npm run build && node scripts/ashore-pictures.mjs rooms items`，再把 21 张画拼成一张，自己看：没有界面残留，没有钥匙，看得出是哪间房。不合适就换一面。
- [ ] **Step 4: 通过并提交** — `npx vitest run tests/unit/ashore-pictures.test.ts` PASS；`feat: pictures of every room, taken from the island itself`

### Task 4: 房间页的骨架，八间都能看

**Files:**
- Create: `tests/e2e/stress.config.ts`、`src/ashore/Room.tsx`、`src/ashore/client/{picker,tracks}.ts`、`src/ashore/styles/room.css`、`tests/unit/ashore-{picker,tracks}.test.ts`
- Modify: `src/ashore/{Document,pages,client}.ts(x)`、`src/audio/player.ts`（把 `Tracks.tsx` 里的 `clockTime` 挪过来导出）、`content/ashore.yaml`、`tests/e2e/{ashore,a11y}.spec.ts`、`playwright.config.ts`

**Interfaces — Consumes:** Task 1 的 `View`、`word`、`link`；Task 2 的全部。
**Produces:**

```tsx
// src/ashore/Room.tsx
export function RoomPage(p: { view: View; room: RoomInfo; all: RoomInfo[] }): VNode;   // 骨架：hello、挑选、细看、页尾
export function Passage(p: { view: View; lines: Line[] }): VNode;                      // 旁白、机器人、声音，用 speaker()
export function Cover(p: { view: View; work: Work }): VNode;                           // 有图用图（object-fit: contain），没有就是色块加标题
export function Tracks(p: { view: View; tracks: Track[] }): VNode;
export interface Look { picker(p: { view: View; works: Work[] }): VNode; detail(p: { view: View; work: Work }): VNode }
export const LOOKS: Partial<Record<string, Look>>;      // 房间编号 → 自己的样子；没有就用朴素版式。Task 6、7 和第 7 期往里加
```

```ts
// src/ashore/client/picker.ts
export function pick(ids: string[], hash: string): string | undefined;                 // 找不到就是第一件
export function step(ids: string[], now: string, key: string): string;                 // 左上 -1，右下 +1，Home、End；到头就停
export function startPicker(root: HTMLElement, onChange?: (id: string) => void): void;
// src/ashore/client/tracks.ts
export function startTracks(root: HTMLElement): void;
```

HTML 约定，脚本只认这些：挑选 `<nav data-picker><a href="#id" data-pick="id">`；细看 `<article data-work="id" id="id"><h2 tabindex="-1">`；语言链接 `data-other`；曲子 `<li data-track data-src>`，里面有按钮、滑杆、`role="status"` 的一行字，和 `<noscript>` 里的原生 `<audio controls preload="none">`。

- [ ] **Step 1: 写会失败的单元测试** — `pick(['a','b'], '#b')→'b'`；`'#zzz'`、`''`、`'#%E0%A4%A'`（坏的转义）→`'a'`；空列表→`undefined`。`step` 的六个键和两头。`Cover` 没图时有标题和 `paperOf` 的颜色，有图时 `alt` 是作品名。`Passage` 每段都写出说话的人，旁白除外。空房间渲染出 `empty`。
- [ ] **Step 2: 写会失败的端到端测试**

```ts
test('关掉脚本，每间房的作品一件不少', …)              // 八页；article[data-work] 的数目等于内容里的，全部可见；编曲间六首都有 audio
test('点哪件看哪件，网址跟着变，刷新还在', …)            // 点第二张 → 只有它可见，hash 对；reload 后仍是它；后退离开这一页，不是退回上一件
test('方向键换一件，焦点跟着走；回车把焦点交给标题', …)
test('链接里的编号不认识：停在第一件，没有报错', …)       // #no-such
test('打开时带着 #编号就是那一件；换语言还是那一件', …)
test('手机上点了一件，细看滚进屏幕', …)                  // 390×844，点最后一件后标题在视口内
test('顶栏：窄屏收成菜单，键盘打得开；当前房间标出来', …)  // aria-current="page"
test('曲子能放、能停、能拖；换一首时上一首停下', …)
test('曲子拿不到时说一句', …)                            // route 掐掉 mp3，status 写 trackFailed
test('二十件、很长的名字、没有作者和外链、长方形的封面都放得下', …)  // 5194，见 Step 3；390、1280 都不横向溢出，封面的长宽比等于原图
```

- [ ] **Step 3: 造一份挤满的内容。** 新的 `tests/e2e/stress.config.ts`（根目录是仓库，输出到 `node_modules/.ashore-stress-dist`，端口 5194，加进 `playwright.config.ts` 的 `webServer`）在 `node_modules/.ashore-stress/` 里复制 `content/` 和 `public/{songs,ashore}`，再加：17 张不上墙的唱片（一张名字 80 个字、一张没有外链、一张作者是“……”、一张带 2:1 的图），三部电影，删掉动漫房的作品（试“还空着”），三篇 `posts`（中文、英文、两种都有）；然后用 `ashorePlugin(SITE, 那个目录)` 构建，只有靠岸，没有游戏。
- [ ] **Step 4: 运行，确认失败** — `npx vitest run tests/unit/ashore-picker.test.ts` 和 `npx playwright test ashore`，Expected: FAIL
- [ ] **Step 5: 实现。** 换一件用 `history.replaceState`，同时改语言链接的 `#`，听 `hashchange`。点或方向键后焦点留在挑选里；用键盘回车（`event.detail === 0`）时交给标题。细看不在视口里才滚动，“减少动态效果”时不带动画。样式里 `html.js` 才隐藏没选中的，`js` 这个类由脚本加上。曲子用 `createPlayer`，一页共用一个。朴素版式：底图上压一层暗，左边一列挑选，右边一张纸；窄于 860 上下排。每间房的主色写成 CSS 变量，取自设计第 5 节最后一段。

  顶栏：窄于 900 用 `<details>` 做菜单，不靠脚本；英文在 900 到 1360 之间房间名单独占第二行。页尾：和这间房有关的文章（论文已经在挑选里，不重复），前后两间房，首尾相接。

  补的文字：`onWall` 墙上的 / On the wall；`others` 没上墙的 / Not on the wall；`also` 还有这些 / Also here；`empty` 还空着 / Nothing here yet；`related` 说到这间房的 / Writing that belongs here；`readAll` 读全文 / Read the whole thing；`next-room`、`prev-room` 下一间 / Next room、上一间 / Previous room。放、停、进度、放不出来沿用 `ui.yaml` 的 `trackPlay`、`trackPause`、`trackAt`、`trackSpan`、`trackFailed`。

- [ ] **Step 6: 通过，并看一眼** — 上面两条命令 PASS；`a11y.spec.ts` 加八间房中英各一次。截 1280 和 390 两种宽度看：字都在底色上，没有挤在一起。
- [ ] **Step 7: Commit** — `feat: eight rooms, a page each`

### Task 5: 首页，剖开的岛

**Files:** Create: `src/ashore/Home.tsx`、`src/ashore/client/home.ts`、`src/ashore/styles/home.css`、`tests/unit/ashore-home.test.ts`、`public/ashore/img/home.jpg`；Modify: `src/ashore/pages.tsx`、`src/state/save.ts`（导出 `KEY`）、`content/ashore.yaml`、`tests/e2e/{ashore,a11y}.spec.ts`

**Interfaces — Consumes:** `rooms`、`count`、`articles`、`Tracks`、`startTracks`。
**Produces:** `HomePage(p: { view: View; rooms: RoomInfo[]; articles: Article[] }): VNode`；`client/home.ts` 的 `litKeys(storage: Storage | null): string[]`、`other(n: number, last: number | null, random: () => number): number`、`startHome(root: HTMLElement): void`

- [ ] **Step 1: 写会失败的单元测试** — `litKeys`：正常存档给出 `keys`；`null`、取值时抛错、`'{'`、`{"v":2}`、`keys` 不是数组，都给 `[]`。`other(3, 1, r)` 对任何 `r` 都不等于 1 且在范围内；`other(1, 0, r)` 是 0。“刚漂来的”是列表里前三篇非论文；不足三篇有几篇写几篇，一篇没有写“还空着”。
- [ ] **Step 2: 写会失败的端到端测试**

```ts
test('八间房都点得到，上下对齐，名字和件数一直看得见', …)    // 唱片店和游戏厅的左边差 ≤1px；h1、名牌可见
test('键盘走到一间：灯亮，说出那句话，不挡住名牌', …)          // focus 后 .hello 可见，和名牌的框不相交；中英都查最长的那句
test('触屏没有那句话，灯都亮着', …)                            // hasTouch、isMobile，390 宽；一行两间，地上四间都在水面之上
test('随手翻到每次不同，点了去那一件', …)                      // reload 五次，相邻两次不同；链接打开后就是那件
test('点亮过的房间有灯；没玩过、存档坏了都没有，也不报错', …)   // localStorage 三种；读完存档内容不变
test('关掉脚本：随手翻到有一件，曲子有原生播放器', …)
```

- [ ] **Step 3: 运行，确认失败** — `npx vitest run tests/unit/ashore-home.test.ts`、`npx playwright test ashore`
- [ ] **Step 4: 实现，照 [home.jpg](../specs/ashore/home.jpg) 的气氛。** 天和海是 `sky.webp`、`sea.webp`；屋顶用 `clip-path`；暗用 `filter: brightness(.62)`，亮时去掉，外面一圈 `#46f08c`；`@media (hover: none)` 全亮，不显示那句话。那句话放在房间格子上方内侧，纸色底，允许盖住画面但不盖名牌。作品和曲子全部写进 HTML，除第一件外都 `hidden`，脚本随机换一件，用 `sessionStorage` 记住上一次是哪件。灯：名牌带 `data-key`，脚本读存档后加上小灯，读屏念 `lit`。

  补的文字：`drifted` 刚漂来的 / Just washed up；`leaf` 随手翻到 / Opened at random；`computer` 编曲间的电脑 / On the old computer；`lit` 你点亮过 / You’ve lit this one；`allWriting` 全部文章 / All writing。

- [ ] **Step 5: 生成预览图** — `npm run build && node scripts/ashore-pictures.mjs home`：截 1200×630 的英文首页，八间灯全亮，不要顶栏和下面三栏。图片测试加上 `home.jpg`。
- [ ] **Step 6: 通过并看图** — 单元、`npx playwright test ashore a11y` PASS；截 1920、1280、768、390 自己看。Commit — `feat: the island, cut open`

### Task 6: 唱片店

**Files:** Create: `src/ashore/RecordShop.tsx`、`src/ashore/styles/record-shop.css`；Modify: `src/ashore/{Room,client}.ts(x)`、`content/ashore.yaml`、`tests/e2e/ashore.spec.ts`

**Interfaces — Consumes:** `Look`、`Cover`、`Passage`。**Produces:** `recordShop: Look`，登记进 `LOOKS['record-shop']`

- [ ] **Step 1: 写会失败的端到端测试**

```ts
test('选中的唱片在最前面，黑胶露出一半', …)          // 选中的封套 z-index 最大；.disc 露出的宽度在 40%–60%
test('唱片箱：翻标签看没上墙的，选一张就抽出来', …)   // 5194，20 张；每张都点得到，选中后封套、内页都是它
test('现在只有墙上三张：不出现空的唱片箱标签', …)
test('内页说明放得下最长的一段对话', …)              // 中英每张唱片，1280×720 和 390：内页不裁字、不横向溢出
test('减少动态效果：抽出来不带动画', …)              // transition-duration 为 0s
```

- [ ] **Step 2: 运行，确认失败** — `npx playwright test ashore`
- [ ] **Step 3: 实现，照 [record-shop.jpg](../specs/ashore/record-shop.jpg)。** 底图 `record-shop.webp`，墨绿和木头；封套 270 见方，没选中的错开、各转 ±2°；黑胶用径向渐变画，在封套后面滑出，0.35 秒；内页是米色纸 `#efe5cb`，对话的颜色用游戏里浅底那一套。标签是真的 `role="tablist"`，和左右方向键换唱片不打架：焦点在标签上时方向键换标签。标签文字 `onWall`、`crate` 唱片箱里 / In the crates。箱里的唱片横排只露上边一条，最多露 8 张，其余横向滚动。窄屏：封套和黑胶在上，内页在下。
- [ ] **Step 4: 通过并看图，提交** — `npx playwright test ashore a11y` PASS；`feat: the record shop, with the record half out of its sleeve`

### Task 7: 放映室

**Files:** Create: `src/ashore/ScreeningRoom.tsx`、`src/ashore/client/subtitles.ts`、`src/ashore/styles/screening-room.css`、`tests/unit/ashore-subtitles.test.ts`；Modify: `src/ashore/{Room,client}.ts(x)`、`content/ashore.yaml`、`tests/e2e/ashore.spec.ts`

**Interfaces — Produces:** `screeningRoom: Look`；`client/subtitles.ts` 的 `forward(at: number, length: number): number`（最后一句之后回到 0）、`startSubtitles(root: HTMLElement): { open(id: string): void }`，由 `startPicker` 的 `onChange` 调 `open`

- [ ] **Step 1: 写会失败的测试** — 单元：`forward(0,3)=1`、`forward(2,3)=0`、`forward(0,1)=0`。端到端：

```ts
test('字幕一次一句，中英两行；中文页中文在上，英文页英文在上', …)
test('点银幕、空格、回车都放下一句；放完变成“从头放”', …)
test('放到一半换一部：从第一句开始', …)
test('字幕本是全部对话，写明谁说的', …)              // 条数等于内容里 start 的句数
test('减少动态效果、关掉脚本：字幕本直接摊开，没有“下一句”', …)
test('票根：选中的写“正在放”，后面一张写“下一场”，最后总有一张空的，点不动', …)   // 真实内容两部；5194 五部
test('最长的片名和字幕在 390 宽放得下', …)
```

- [ ] **Step 2: 运行，确认失败**
- [ ] **Step 3: 实现，照 [screening-room.jpg](../specs/ashore/screening-room.jpg)。** 服务器渲染的是摊开的字幕本（`<details open>`，每句两种语言，各带 `lang`），脚本从里面取句子、合上它、显示字幕。银幕底 `#0b0d10`；上面一行 `#ffe27a`，下面一行白；说话人写在前面，用 `styles.css` 里 `.dark` 那套亮色。整块银幕点得动，但只有一个真的按钮，空格、回车交给它；字幕放在 `aria-live="polite"` 里。票根的缺口用 `mask`，不写座位号（示意图上的是随手填的）。

  补的文字：`now` 正在放 / Now showing；`next` 下一场 / Up next；`tba` 还没定 / To be announced；`tbaNote` 空着的票根 / A blank stub；`script` 字幕本 / Full script；`nextLine` 下一句 / Next line；`again` 从头放 / From the top。

- [ ] **Step 4: 通过并看图，提交** — `npx vitest run tests/unit/ashore-subtitles.test.ts`、`npx playwright test ashore a11y` PASS；`feat: the screening room, one line at a time`

### Task 8: 文章和关于我

**Files:** Create: `src/ashore/{Writing,About}.tsx`、`src/ashore/markdown.ts`、`src/ashore/client/filter.ts`、`src/ashore/styles/writing.css`、`tests/unit/ashore-writing.test.ts`；Modify: `src/ashore/{pages,client}.ts(x)`、`content/ashore.yaml`、`tests/e2e/{ashore,a11y}.spec.ts`

**Interfaces — Consumes:** `articles`、`introduction`、`blocks()`（`src/ui/Letter.tsx`）、`letter()`（`src/state/bottles.ts`）。
**Produces:** `WritingPage`、`ArticlePage(p: { view; article; newer?: Article; older?: Article })`、`AboutPage`；`toHtml(markdown: string, root: string): string`

- [ ] **Step 1: 写会失败的单元测试**

```ts
test('Markdown：标题从二级开始，HTML 按字面显示，图片指到 posts/，外链新开', () => {
  const h = toHtml('# 一\n\n<b>x</b> [a](https://a.test) ![图](p.jpg)\n\n> 引\n\n`c`', '../../../');
  expect(h).toContain('<h2>一</h2>'); expect(h).toContain('&lt;b&gt;'); expect(h).toMatch(/src="\.\.\/\.\.\/\.\.\/posts\/p\.jpg"/); expect(h).toMatch(/target="_blank" rel="noopener"/);
});
test('草稿页写着 noindex，改完的没有；论文没有', …)
test('自我介绍两只瓶子接成一篇，中间不断开，只出现在关于我', …)     // 接缝处是“简单说，我是一个”后面紧跟下一段；只剩一只时也成篇
test('关于我：四项、24 个技能、四件东西各有一句、联系方式、源代码', …)
```

- [ ] **Step 2: 写会失败的端到端测试**

```ts
test('列表：每一行都打得开；只看一类，刷新后还是那一类', …)        // 网址 #paper；没有文章的类不出现按钮
test('文章页：上一篇、下一篇和列表的次序一致，两头没有', …)
test('只有英文的论文，中文网址也有，注明只有英文，正文标着 lang="en"', …)
test('一行不超过 38 个汉字或 75 个英文字母', …)                   // 1920 宽，用 Range 量最宽的一行
test('有关的房间：循环播放 → 唱片店；最近 → 没有这一行', …)
test('三篇试写的文章：两种语言、一种语言、图片都显示', …)           // 5194
test('技能点开看介绍，键盘也行；不开脚本也看得到', …)               // <details>
```

- [ ] **Step 3: 运行，确认失败** — `npx vitest run tests/unit/ashore-writing.test.ts`、`npx playwright test ashore`
- [ ] **Step 4: 实现。** 列表底色是沙，左边的小图标用四个内联 SVG（瓶子、纸条、装订的论文、信纸）。文章页 `max-width` 中文 `38em`、英文 `75ch`。瓶子、短文、论文用 `blocks()`；文章用 `toHtml`（`html: false`）。页面说明取正文开头 80 个字，去掉记号。预览图：有关的房间，没有就 `home.jpg`。关于我在两只瓶子还标着 `draft` 时同样 `noindex`。`rest` 的瓶子不写“只有游戏结束后才有”之类的话。

  “这个网站”那段下面是 `island` 的链接。补的文字：`all` 全部 / All；`kind-bottle` 漂流瓶 / Bottles；`kind-thought` 短文 / Short pieces；`kind-paper` 论文 / Papers；`kind-post` 文章 / Articles；`newer` 上一篇 / Previous；`older` 下一篇 / Next；`belongs` 和这间房有关 / Goes with；`voices` 脑子里的声音 / The voices；`site` 这个网站 / This site；`siteText`：

  > 这个网站有两种逛法，你现在看的是其中一种。另一种是一座可以走进去的岛，房间是同样的房间，多几个陪你说话的机器人。这样的结构，还有脑子里的那些声音，灵感来自《极乐迪斯科》。
  >
  > There are two ways round this site, and this is one of them. The other is an island you can walk into: the same rooms, plus a few robots to talk to. The shape of it, and the voices in the head, were inspired by Disco Elysium.

- [ ] **Step 5: 通过并看图，提交** — 单元和 `npx playwright test ashore a11y` PASS；`feat: writing, and who wrote it`

### Task 9: 通查，给用户看

**Files:** Modify: `tests/e2e/{ashore,publish}.spec.ts`、`README.md`（“改内容”表里加 `ashore.yaml`、`posts/`；画面怎么重拍）

- [ ] **Step 1: 写通查的测试**

```ts
test('子路径下每一页、每个站内链接都打得开，不请求别人的域名', …)     // publish.spec：从 /Personal-Homepage/ashore/ 顺着链接走完所有页；没有 404；请求全在本域；#编号都存在
test('390、768、1280、1920 都不横向溢出', …)                        // 首页、八间房、列表、一篇文章、关于我，中英
test('4 Mbps 下 2 秒内看得见字', …)                                 // CDP 限速 500 KB/s、延迟 40 ms，不用缓存；首页、唱片店、一篇文章的 first-contentful-paint < 2000
test('首页图片 ≤900 KB；房间页首屏图片 ≤500 KB，不加载 three', …)
test('整站不出现走廊、动力室、船长室和它们的英文名', …)               // 所有生成的 HTML，三个地点的 name 都不在
test('预览图地址存在，1200×630', …)
```

- [ ] **Step 2: 全部跑一遍** — 同时跑 `npm test` 和 `npx tsc --noEmit`；然后 `npm run build && node scripts/check-size.mjs`；最后 `npx playwright test`。Expected: 旧的 590 个单元、160 个端到端连同新的全过；游戏首屏 ≤500 KB（目前约 179 KB），靠岸脚本 ≤40 KB。首屏大小若变了 5 KB 以上，查是不是拆分文件带进了别的东西。
- [ ] **Step 3: 自己逛一遍** — 从首页开始，中英各走完唱片店、放映室、一篇文章、关于我；只用键盘再走一遍；390 宽再走一遍。看到不对的，先补测试再改。
- [ ] **Step 4: Commit** — `docs: how to write for ashore, and retake its pictures`
- [ ] **Step 5: 给用户看** — 开发服务器打开 `http://localhost:5190/ashore/`，附首页、唱片店、放映室、一篇文章的截图。说明：没有合并、没有发布；另外六间是临时的样子；请用户定唱片店和放映室这两种样子，第 7 期照着做其余六间。

## 不在这一期

书店、工作室、游戏厅、沉思阁、动漫房、编曲间各自的样子，神户小鸟和三只抽屉，游戏里通往靠岸的四个入口，合并和发布：都在第 7 期。
