# 离岸 / OFFSHORE

Alexander Du 的个人主页，一座可以逛的岛。你在岛上醒来，不记得自己是谁，靠房间里的唱片、书和电影把自己想起来。中英文双语。

目前是第 3 期：标题、开场、岸边和沙滩上的漂流瓶、地图、人物页、道具栏，以及唱片店（爵士）、书店（索引）、放映室（二十四）、工作室（草稿）。每间房的墙下面有一个可以翻的展柜。地下一层还没有开。设计见 [docs/superpowers/specs](docs/superpowers/specs/2026-12-28-offshore-design.md)。

## 运行

```
npm install
npm run dev        # http://localhost:5190
npm run build      # 检查类型和内容，输出到 dist/
npm run preview    # 看构建结果，http://localhost:5191
```

`?lang=zh`、`?lang=en` 指定语言；`?place=` 跳过标题，直接进房间：`record-shop`、`bookshop`、`screening-room`、`workshop`、`shore`。

## 改内容

所有文字都在 `content/`，改完保存即可，不用动代码。每条都要写 `zh` 和 `en`；漏写、编号写错或对话走不通时，构建会报出文件名和位置。

| 文件 | 内容 |
|---|---|
| `me.yaml` | 名字，显示在标题页、网页标题和联系方式里 |
| `stats.yaml`、`skills.yaml` | 四项属性的数值；24 个技能的名字、数值、在意什么、自我介绍 `intro` |
| `works/*.yaml` | 作品，一件一个文件，按文件名排序 |
| `talks/<地点>.yaml` | 房间里的对话 |
| `bottles/*.yaml` | 漂流瓶，一只一个文件，按文件名排序 |
| `shelves/<地点>.yaml` | 展柜里只有图片和名字的东西 |
| `keys.yaml`、`items.yaml` | 钥匙、想起来的物品，和它们带回的记忆 |
| `places.yaml`、`keepers.yaml` | 地点和机器人 |
| `contact.yaml` | 联系方式，现在只有 GitHub |
| `ui.yaml` | 按钮和提示 |

**加一件作品**：复制一个同类文件，改 `id`、标题、链接和对话，并把 `featured` 改成 `false`。

| 类型 | 从哪个文件复制 | 放在哪里能翻到 | 西墙位置 |
|---|---|---|---|
| 专辑 | `1-koibito-e.yaml` | 唱片箱 | 3 |
| 书 | `book-1-the-trial.yaml` | 书架 | 4 |
| 影片、动画 | `film-5-yi-yi.yaml` | 海报柜 | 5 |
| 项目 | `project-1-learning-ros2.yaml` | 图纸柜 | 3 |

**往展柜里放别的东西**：只要图片和名字，写在 `content/shelves/<地点>.yaml`，图片放进 `public/shelves/`，写法见 [public/shelves/README.txt](public/shelves/README.txt)。没上墙的作品会自动排在它们前面。

想换上西墙，就把其中一件改成 `false`，再把新的改成 `true`。《逻辑哲学论》里夹着书店的钥匙，它要留在墙上；要换掉它，先把钥匙挪进别的对话。没有外链的作品，`links` 写 `[]`，同时删掉带 `links: true` 的选项。

项目可以不写作者和年份。作者 `by` 有两种写法：中英文一样就写一行 `by: Black Country, New Road`，不一样就分开写 `zh` 和 `en`。

**放封面**：把图片放进 `public/covers/`，文件名和作品里的 `image` 一致。唱片正方形，书 2:3，海报 27:40，长边 1200 像素左右。比例不同会居中裁切，不会变形。没有图片时显示写着标题的占位封面。全部文件名见 [public/covers/README.txt](public/covers/README.txt)。

**漂流瓶**：在 `content/bottles/` 里放一个文件，文件名前面的数字决定先后。

```yaml
id: rainy-day              # 不能和别的瓶子重复
draft: true                # 草稿。构建时会列出来提醒；改好以后删掉这一行，访客看不出区别
needs: { wall: bookshop }  # 什么时候漂来，条件见下表；不写就是一开始就在沙滩上
title: { zh: 下雨天, en: A rainy day }
date: 2026 年冬天           # 可以不写；2026.10 这样的要加引号
image: rain.jpg            # 可以不写，图片放进 public/bottles/
body:                      # 中英文至少写一种，另一种语言下会注明
  zh: |
    第一段。

    空一行就是下一段，
    只换行就只换行。
```

现在的 10 只都是草稿，等着改。

**选项的条件**：对话里的选项可以带 `needs`，全部满足才出现。每一段都至少要有一个不带条件的选项。

| 条件 | 什么时候出现 |
|---|---|
| `anyWork: 地点` | 看过这间房的任意一件作品 |
| `stuck: 地点` | 看过三样东西，还没拿到这间房的钥匙 |
| `hasKey: 钥匙`、`lacksKey: 钥匙` | 有、没有这把钥匙 |
| `seen: 对话` | 看过这段对话，例如 `screening-room:can` |
| `wall: 地点` | 看完这间房墙上的全部作品 |
| `hasItem: 物品` | 想起过这件物品，例如 `ros-car` |

同一段话想随进度换一种说法，就在那一段加 `instead`：条件满足时改听另一段。例如机器人第二次开口、钥匙拿走后的胶片盒。

```yaml
instead:
  - needs: { hasKey: screening-room-key }
    go: empty
```

`places.yaml` 里的 `browse` 是点哪样东西能翻到没上墙的作品，例如唱片店是 `bins`。

联系方式这样写：

```yaml
- name: { zh: 邮箱, en: Email }
  url: mailto:you@example.com
```

## 测试

```
npm test                          # 规则、内容、场景
npm run e2e                       # 在浏览器里走一遍，默认用本机的 Edge
node scripts/check-size.mjs       # 首屏体积，先 build
node scripts/measure.mjs bookshop # 帧时间，先 build，会打开一个窗口；也可以写别的房间、shore 或 items
```

没有 Edge 时，先 `npx playwright install chromium`，再把环境变量 `PW_CHANNEL` 设成空字符串。

## 性能

2026-12-28，笔记本，Intel 核显，3200×2000 屏幕，Edge，关闭刷新率上限，四个朝向各录 3 秒，取每帧平均：

| 画面 | 1280×720 | 1600×1000，2 倍缩放（这块屏幕的全屏） |
|---|---|---|
| 唱片店 | 8.7–9.3 ms | 14.4–15.7 ms |
| 书店 | 8.9–9.7 ms | 14.8–16.0 ms |
| 放映室 | 8.8–9.9 ms | 14.4–16.2 ms |
| 工作室 | 9.3–11.3 ms | 14.7–15.9 ms |
| 岸边 | 9.1–10.2 ms | 14.7–15.9 ms |
| 道具栏，四把钥匙和小车 | 5.7 ms | 10.7 ms |

打开面板时，后面的房间隔一帧才画一次，所以道具栏反而更快。测的时候机器上还开着别的程序，同一个画面前后两次能差 2 ms。2 倍缩放下连续测放映室，浏览器页面崩过几次；当时整机可用内存一度只剩 0.4 GB，网页自己的内存没有上涨，推测是内存不足，没有拿到崩溃代码。

首屏脚本和样式 124 KB（gzip），上限 500 KB。

**手机：未测。** 要求是近三年的中端手机不低于 30 帧，还没有用真机验证。
