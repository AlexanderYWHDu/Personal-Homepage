# 离岸 / OFFSHORE

一座可以逛的个人主页。你在岛上醒来，不记得自己是谁，靠房间里的唱片、书和电影把自己想起来。中英文双语。

目前是第 1 期：标题、开场、岸边、地图、唱片店和爵士、道具栏。设计见 [docs/superpowers/specs](docs/superpowers/specs/2026-12-28-offshore-design.md)。

## 运行

```
npm install
npm run dev        # http://localhost:5190
npm run build      # 检查类型和内容，输出到 dist/
npm run preview    # 看构建结果，http://localhost:5191
```

`?lang=zh`、`?lang=en` 指定语言；`?place=record-shop` 跳过标题，直接进唱片店。

## 改内容

所有文字都在 `content/`，改完保存即可，不用动代码。每条都要写 `zh` 和 `en`；漏写、编号写错或对话走不通时，构建会报出文件名和位置。

| 文件 | 内容 |
|---|---|
| `skills.yaml` | 24 个技能的名字、在意什么、数值（现在是占位数值） |
| `works/*.yaml` | 作品，一件一个文件，按文件名排序 |
| `talks/<地点>.yaml` | 房间里的对话 |
| `keys.yaml` | 钥匙和它带回的记忆 |
| `places.yaml`、`keepers.yaml` | 地点和机器人 |
| `contact.yaml` | 联系方式，现在是空的 |
| `ui.yaml` | 按钮和提示 |

**加一张专辑**：复制 `content/works/1-koibito-e.yaml`，改 `id`、标题、链接和对话，并把 `featured` 改成 `false`。它会出现在唱片箱里，点“唱片箱”能翻到。西墙只有三个位置，想换上墙的唱片，就把其中一张改成 `false`，再把新的改成 `true`。没有外链的作品，`links` 写 `[]`，同时删掉带 `links: true` 的选项。

**放封面**：把图片放进 `public/covers/`，文件名和作品里的 `image` 一致，正方形、边长 800 像素左右。没有图片时显示写着标题的纸套。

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
node scripts/measure.mjs          # 帧时间，先 build，会打开一个窗口
```

没有 Edge 时，先 `npx playwright install chromium`，再把环境变量 `PW_CHANNEL` 设成空字符串。

## 性能

2026-12-28，笔记本，Intel 核显，3200×2000 屏幕，Edge，关闭刷新率上限后唱片店四个朝向各录 4 秒：

| 窗口 | 平均每帧 |
|---|---|
| 1280×720 | 9.0–10.9 ms |
| 1600×1000，2 倍缩放（这块屏幕的全屏） | 13.1–15.8 ms |

岸边两个朝向在 1600×1000 下各录两次，平均 10.0–14.0 ms；另一轮更长的测试里，10 段中有 2 段到了约 21 ms。

首屏脚本和样式 92 KB（gzip），上限 500 KB。

**手机：未测。** 要求是近三年的中端手机不低于 30 帧，还没有用真机验证。
