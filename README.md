# 离岸 / OFFSHORE

**中文** | [English](README.en.md)

Alexander Du 的个人主页，一座可以逛的岛。你在岛上醒来，不记得自己是谁，靠房间里的唱片、书和电影把自己想起来。中英文双语。

一个网站，两个入口：

- **直接看**（`/ashore/`，英文在 `/ashore/en/`）：普通网页，不用玩。主页是一张桌子，桌上每样东西通到一个栏目：唱片、书、电影、动漫、游戏、项目、论文、我的曲子；另有文章、近况、关于和 RSS。**给没玩过的人看，发这个地址：<https://alexanderywhdu.github.io/Personal-Homepage/ashore/>。**
- **游戏**（根地址 `/`）：从醒来到结局都能走完。标题页、菜单、画不出 3D 时的提示和关掉 JavaScript 时的说明里，都有“直接看”的链接。

**下面和 `content/` 里写着结局，还没玩过的话先别看。**

- 岛上：标题、开场、岸边和沙滩上的漂流瓶，以及唱片店（爵士）、书店（索引）、放映室（二十四）、工作室（草稿）。
- 地下一层：四间房的地上各藏着一块活板，和地板一样的木纹，只有一条缝透光，掀开顺着梯子下去。游戏厅（投币）、沉思阁（反问）、动漫房（赛璐璐）、编曲间（休止），中间是一条走廊。
- 走廊两头：钥匙集齐以后，南面的门通动力室（压舱）；在那里找到第九把钥匙，打开北面的铁门，上一段楼梯就是船长室，读完日志，翻到最后一页，就是结局。之后登记簿、地图和岸边会有一点变化，还会多漂来一只瓶子。
- 随时能打开：地图、人物、道具栏、漂流瓶。

设计见 [游戏](docs/superpowers/specs/2026-12-28-offshore-design.md)和[直接看的那一版](docs/superpowers/specs/2026-12-30-desk-design.md)（[更早的一稿](docs/superpowers/specs/2026-12-29-ashore-design.md)）。

## 运行

```
npm install
npm run dev        # http://localhost:5190，直接看的在 http://localhost:5190/ashore/
npm run build      # 检查类型和内容，输出到 dist/
npm run preview    # 看构建结果，http://localhost:5191
```

**语言自己选**：先看读者有没有点过“中文 / English”；没有就看浏览器的语言里有没有中文，再看电脑的时区是不是国内；都不是就用英文。只在浏览器里判断，不查 IP，也不向别的网站打听。从别处来到主页时会直接换到那种语言；别的页不换，只在页首说一声另一种语言也有。

`?lang=zh`、`?lang=en` 给游戏指定语言；`?place=` 跳过标题，直接进房间：`record-shop`、`bookshop`、`screening-room`、`workshop`、`shore`，地下是 `arcade`、`contemplation`、`anime-room`、`composition-room`、`corridor`、`aft`（动力室）、`fore`（船长室）。最后两间要存档里已经有钥匙才进得去。

## 改内容

### 用编辑页改

双击 `改内容.cmd`，或者运行 `npm run edit`，浏览器会打开 <http://localhost:5190/edit/>。它只在自己的电脑上有，不会发布出去。

1. **找到要改的地方**：在“找一句话”里打网站或游戏里看到的半句话，或者从左边的目录点进去。
2. **改**：中文在左，英文在右。英文可以空着，以后由 Claude 补。对话里能加话、加选项、新写一段；也能加作品、换封面、写文章和瓶子。
3. **保存**（Ctrl+S）：写进 `content/`。没保存就关掉也不会丢，下次打开还在。
4. **看效果**：按右上角的“看效果”，在新窗口里看这一页或者演这段对话；对话里每一段旁边还有“从这里演”。
5. **不知道怎么改的**，写在那一页最下面的“留言给 Claude”里。
6. 改完，对 Claude 说“看一下我改的”。它会照留言改、补英文、跑测试，问过你再发布。

“我改了什么”列出和上次提交不一样的每一处，都能单独还原。整份新加的作品、文章和瓶子，要拿掉就在那一页留言告诉 Claude。

### 直接改文件

所有文字都在 `content/`，改完保存即可，不用动代码。每条都要写 `zh` 和 `en`；漏写、编号写错或对话走不通时，构建会报出文件名和位置。

| 文件 | 内容 |
|---|---|
| `me.yaml` | 名字，显示在标题页、网页标题、联系方式和日志最后一页；仓库地址 `repo`，标题页的简介会链过去；出发地 `from` 和出发日期 `date`，见下面 |
| `stats.yaml`、`skills.yaml` | 四项属性的数值；24 个技能的名字、数值、在意什么、自我介绍 `intro` |
| `works/*.yaml` | 作品，一件一个文件，按文件名排序；两个入口共用，各用哪几行见下面 |
| `talks/<地点>.yaml` | 房间里的对话 |
| `bottles/*.yaml` | 漂流瓶，一只一个文件，按文件名排序 |
| `papers/<编号>.zh.md`、`.en.md` | 论文全文 |
| `thoughts/*.yaml` | 沉思阁抽屉里的短文，一篇一个文件，按文件名排序 |
| `tracks.yaml` | 编曲间电脑里的曲子 |
| `shelves/<地点>.yaml` | 展柜里只有图片和名字的东西 |
| `keys.yaml`、`items.yaml` | 钥匙、想起来的物品，和它们带回的记忆；物品的 `plain` 是网页上的说明 |
| `places.yaml`、`keepers.yaml` | 地点和机器人 |
| `contact.yaml` | 联系方式，现在只有 GitHub |
| `ui.yaml` | 按钮和提示；标题页那段简介是 `about` |
| `about.yaml` | “关于”里的自我介绍；`who` 是一句“做什么的”，写了就出现在主页名字下面 |
| `now.yaml` | 主页上的“近况”，几条都行，一条都不写就没有这块；改完把 `updated` 也改掉 |
| `posts/<编号>.zh.md`、`.en.md` | 长文章，只在网页里 |
| `ashore.yaml` | 网页自己的按钮、栏目名和提示；“关于”最后那段是 `siteText` |

瓶子、短文、论文和文章的编号就是网址（`/ashore/writing/<编号>/`），四种合在一起不能重复，发出去以后别改。

**一件作品，两边各说各的**：标题、作者、年份、封面和链接共用；机器人和技能说的话（`talk`）只在游戏里，网页上用的是下面这几行平常话，都可以不写，不写的那块就不出现。

```yaml
added: "2027-01-15"        # 哪天放上来的；写了才会出现在主页的“最近”和 RSS 里
plain: { zh: …, en: … }    # 代替 note 的一句话；note 离开游戏就看不懂时才写
about:                     # 讲什么，一句一条。电影和游戏里一次放一句
  - { zh: …, en: … }
how: [ … ]                 # 只有项目用：怎么做
state: [ … ]               # 只有项目用：做到哪一步
facts:                     # 资料，一行一条
  - { label: { zh: 片长, en: Length }, text: { zh: 109 分钟, en: 109 minutes } }
mine: { zh: …, en: … }     # 我的话：你自己想说的一句
```

`talk` 也可以不写，游戏里会自动只说 `note` 那一句。

**小车第一次自己上路以后**，这几处要一起改：`works/project-1-learning-ros2.yaml` 的 `state` 和对话里的 `state` 那段、`now.yaml`、`items.yaml` 里 `ros-car` 的 `memory`，还有 `bottles/10-car.yaml` 和 `bottles/15-rest.yaml`。

**出发地和出发日期**：日志最后一页有这两栏，现在写着“被水泡开了”。想填的时候在 `me.yaml` 里加上，可以只填一个。都要加引号：地名里的逗号、日期里的点，不加引号会读错：

```yaml
from: { zh: "某个地方", en: "Somewhere, Far Away" }
date: "2026.10"
```

**为什么出航**：整个故事只有一处提到原因，就是 `content/talks/fore.yaml` 里 `log` 的 `torn` 那一段，现在是“写在前一页，前一页撕掉了”。想好以后改这一段就行，别处的话不用动。旁边插话的声音说起写日志的人时用“他”，“他就是你”留到最后一页。已经玩到结局的人，可以在日志里选“从头再看一遍”看到新写的。

**地图上的位置**：`places.yaml` 里每个地点的 `x` 和 `y`。上下两层对应的房间要写同一个位置（活板正对着下面那间），写得不一样测试会报错。

**画面里的字只用英文**：封面、图纸、表盘和抽屉标签都是。鼠标指到东西时冒出来的名字跟着语言走，写在 `ui.yaml` 里。

**名字**：对话和瓶子里写 `{name}`，会换成 `me.yaml` 里的名字。

**加一件作品**：复制一个同类文件，改 `id`、标题、链接、`added` 和上面那几行，对话改掉或整段删掉，并把 `featured` 改成 `false`。网页上不用另外管：书多一根书脊，电影多一张票，项目多一张图纸。

| 类型 | 从哪个文件复制 | 放在哪里能翻到 | 墙上位置 |
|---|---|---|---|
| 专辑 | `1-koibito-e.yaml` | 唱片箱 | 3 |
| 书 | `book-1-the-trial.yaml` | 书架 | 4 |
| 影片 | `film-2-yi-yi.yaml` | 海报柜 | 5，现在挂了 2 张 |
| 项目 | `project-1-learning-ros2.yaml` | 图纸柜 | 3 |
| 视觉小说 | `game-1-seabed.yaml` | 盒子柜 | 3 |
| 其他游戏 | `game-4-disco-elysium.yaml` | 卡带柜 | 3 |
| 动画 | `anime-1-tatami-galaxy.yaml` | 录像带柜 | 3 |
| 论文 | `paper-1-failure-of-the-form.yaml` | 文件柜 | 4，现在挂了 3 篇 |

游戏厅有两面墙，所以游戏要多写一行：视觉小说写 `wall: novels`，其他写 `wall: games`。

**往展柜里放别的东西**：只要图片和名字，写在 `content/shelves/<地点>.yaml`，图片放进 `public/shelves/`，写法见 [public/shelves/README.txt](public/shelves/README.txt)。没上墙的作品会自动排在它们前面。

想换上墙，就把其中一件改成 `false`，再把新的改成 `true`。《逻辑哲学论》里夹着书店的钥匙，它要留在墙上；要换掉它，先把钥匙挪进别的对话。没有外链的作品，`links` 写 `[]`，同时删掉带 `links: true` 的选项。

项目和论文可以不写作者；年份都可以不写。作者 `by` 有两种写法：中英文一样就写一行 `by: Black Country, New Road`，不一样就分开写 `zh` 和 `en`。

**加一篇论文**：在 `works/` 里写标题、`note`（一句话介绍）和 `abstract`（摘要，可以不写），`talk` 可以不写，会自动有“看摘要”“读全文”。全文放 `content/papers/<编号>.en.md` 或 `.zh.md`，编号就是论文的 `id`；有哪种语言就放哪种，另一种语言下会注明。空一行是下一段，`## ` 开头是小标题，`*…*` 是斜体，别的记号会原样显示。放进去的全文谁都能看到，先删掉老师的名字、课号和学号。

**加一篇短文**：在 `content/thoughts/` 里放一个文件，写法和漂流瓶一样，只是没有 `needs`。

**加一首曲子**：把 mp3 或 m4a 放进 `public/songs/`，再在 `content/tracks.yaml` 里加一条，排在前面的先列。只放自己的曲子，别人的歌写成外链。

```yaml
- id: rain
  title: { zh: 雨, en: Rain }
  file: rain.mp3
  length: "1:05"           # 可以不写；要加引号
```

**写一篇文章**：放一个 `content/posts/<编号>.zh.md` 或 `.en.md`，有哪种语言写哪种，另一种语言的页面会注明。用 Markdown：小标题、列表、链接、图片、代码、引用、表格都可以，HTML 会按字面显示。图片放进 `public/posts/`，正文里只写文件名。写错时构建会报出文件名。

```markdown
---
title: { zh: 标题, en: Title }   # 两种语言都写了的话，这几行要一样
date: "2027-01-15"
image: cover.jpg                # 可以不写
---
正文。

![说明](photo.jpg)
```

文章列表里有日期的在前，新的在上；没写日期的瓶子和短文（网页上都叫“随笔”）排在后面。`introduction`、`rest` 和 `finder` 三只瓶子只在游戏里。标着 `draft` 的页面看得到，但会告诉搜索引擎不要收录，也不进 RSS。

**RSS**：`/ashore/feed.xml` 和 `/ashore/en/feed.xml`，自动生成，有写了 `added` 的作品和写了完整日期（年月日）的随笔、长文，最多三十条。

**重画网页上的图片**：桌子、各栏目的背景和四件东西的图，是用游戏的模型画出来的，放在 `public/ashore/img/`。房间改了样子、加了物品，或者换了最前面的两张唱片、给它们放了封面（桌上靠墙的就是这两张）以后重画，不用先 build：

```
node scripts/ashore-pictures.mjs            # 全部，一分钟左右
node scripts/ashore-pictures.mjs desk       # 只画桌子；也可以写 rooms（各栏目的背景）或 items（四件东西）
```

桌上的东西点哪里算点到，也是这时算出来的，写在 `src/ashore/desk.json`，不用手改。

**放封面**：把图片放进 `public/covers/`，文件名和作品里的 `image` 一致。唱片正方形，书和游戏 2:3，海报 27:40，长边 1200 像素左右。比例不同会居中裁切，不会变形。没有图片时显示写着标题的占位封面。全部文件名见 [public/covers/README.txt](public/covers/README.txt)。

**漂流瓶**：在 `content/bottles/` 里放一个文件，文件名前面的数字决定先后。

```yaml
id: rainy-day              # 不能和别的瓶子重复
draft: true                # 草稿。构建时会列出来提醒；改好以后删掉这一行，访客看不出区别
needs: { wall: bookshop }  # 什么时候漂来，条件见下表；不写就是一开始就在沙滩上
title: { zh: 下雨天, en: A rainy day }
date: 2026 年冬天           # 可以不写；2026.10 这样的要加引号
image: rain.jpg            # 可以不写，图片放进 public/bottles/
soot: true                 # 可以不写；写了就说明瓶口有一圈熏黑
body:                      # 中英文至少写一种，另一种语言下会注明
  zh: |
    第一段。

    空一行就是下一段，
    只换行就只换行。
```

现在的 15 只瓶子和 3 篇短文都是草稿，等着改。

**选项的条件**：对话里的选项可以带 `needs`，全部满足才出现。每一段都至少要有一个不带条件的选项。

| 条件 | 什么时候出现 |
|---|---|
| `anyWork: 地点` | 看过这间房的任意一件作品 |
| `stuck: 地点` | 看过三样东西，还没拿到这间房的钥匙 |
| `hasKey: 钥匙`、`lacksKey: 钥匙` | 有、没有这把钥匙 |
| `seen: 对话` | 看过这段对话，例如 `screening-room:can` |
| `wall: 地点` | 看完这间房墙上的全部作品 |
| `hasItem: 物品` | 想起过这件物品，例如 `ros-car` |
| `been: 地点` | 去过这个地点，例如 `corridor` |
| `allKeys: true` | 开放的房间，钥匙全都找到了 |
| `ended: true` | 翻到过日志的最后一页 |

同一段话想随进度换一种说法，就在那一段加 `instead`：条件满足时改听另一段。例如机器人第二次开口、钥匙拿走后的胶片盒。

```yaml
instead:
  - needs: { hasKey: screening-room-key }
    go: empty
```

`places.yaml` 里的 `browse` 是点哪样东西能翻到没上墙的作品，例如唱片店是 `bins`。

地点也可以带 `needs`，条件没满足就进不去；`before` 是在那之前叫什么名字、到什么时候才换成真名。走廊两头的门就是这样写的：

```yaml
needs: { allKeys: true }
before:
  name: { zh: 锁着的门, en: A locked door }
  until: { been: aft }
```

联系方式这样写：

```yaml
- name: { zh: 邮箱, en: Email }
  url: mailto:you@example.com
```

## 发布

网站放在 GitHub Pages：<https://alexanderywhdu.github.io/Personal-Homepage/>。

- **第一次**：在仓库的 Settings → Pages 里，把 Source 选成 GitHub Actions。
- **以后**：推送到 `main` 就会自动检查、构建、更新，几分钟后生效。步骤在 [.github/workflows/pages.yml](.github/workflows/pages.yml)。内容写错时检查不会通过，网站保持原样。
- **换域名**：改 `vite.config.ts` 里的 `SITE`，再到 Settings → Pages 里填域名。
- **分享预览**：图片是 `public/share.jpg`（1200×630），标题和说明在 `index.html` 里。

发布以后，论文全文、曲子和全部瓶子（包括草稿）谁都能看到。浏览器测试要用显卡，不会自动跑，推送前在自己的电脑上跑一遍 `npm run e2e`。

## 测试

```
npm test                          # 规则、内容、场景
npm run e2e                       # 在浏览器里走一遍，默认用本机的 Edge
node scripts/check-size.mjs       # 首屏体积，和编辑页有没有混进网站，先 build
node scripts/measure.mjs bookshop # 帧时间，先 build，会打开一个窗口；也可以写别的房间、shore、aft、fore 或 items，后面加数字是每个朝向录几秒
```

加、换、拿掉作品、论文、曲子和短文，改写瓶子和出航的原因，`npm test` 都不用改。改房间里的对话时，有些测试守着剧情（例如钥匙拿得到、不提前说破），没通过会写出是哪一句；确定要这样改，就把那条测试一起改掉。`npm run e2e` 会点名几件现在有的东西（例如《恋人へ》、柏拉图和尼采那两首、关于自制的那篇论文、几只瓶子的标题），拿掉或改名时要改 `tests/e2e/` 里对应的名字。

没有 Edge 时，先 `npx playwright install chromium`，再把环境变量 `PW_CHANNEL` 设成空字符串。

## 性能

2026-12-29，笔记本，Intel 核显，3200×2000 屏幕，Edge，关闭刷新率上限，四个朝向各录 1 秒，取每帧平均：

| 画面 | 1280×720 | 1600×1000，2 倍缩放（这块屏幕的全屏） |
|---|---|---|
| 唱片店 | 7.7–9.4 ms | 13.1–14.1 ms |
| 书店 | 8.4–9.2 ms | 13.6–14.9 ms |
| 放映室 | 8.2–8.9 ms | 12.3–13.3 ms |
| 工作室 | 8.0–8.2 ms | 12.1–12.6 ms |
| 岸边 | 7.7–8.9 ms | 11.9–13.3 ms |
| 游戏厅 | 8.4–8.8 ms | 12.4–13.1 ms |
| 沉思阁 | 8.3–8.6 ms | 12.6–13.2 ms |
| 动漫房 | 8.2–8.7 ms | 12.3–13.5 ms |
| 编曲间 | 8.1–8.5 ms | 12.1–12.8 ms |
| 走廊 | 7.4–7.6 ms | 11.4–11.7 ms |
| 动力室 | 8.5–8.6 ms | 12.4–12.9 ms |
| 船长室 | 8.1–8.5 ms | 12.3–12.7 ms |
| 道具栏，九把钥匙和四件物品 | 5.6 ms | 8.6 ms |

打开面板时，后面的房间隔一帧才画一次，所以道具栏反而更快。目标是每帧不超过 16 ms。后台开着别的程序时，个别画面会量到 20 ms 左右。

连续测的时候，浏览器页面崩过几次，原因没有查清。只在关掉刷新率上限、让显卡一直满载时出现；按平常的刷新率在同样大小的窗口里换了 32 次房间，没有崩过。

首屏脚本和样式 179 KB（gzip），上限 500 KB。限速 4 Mbps、延迟 150 ms、没有缓存时：标题页 1 秒看得见字，下载 0.39 MB；接着进岸边再下 0.6 MB；直接打开唱片店 3 秒，共 1 MB。

**手机：未测。** 要求是近三年的中端手机不低于 30 帧，还没有用真机验证。
