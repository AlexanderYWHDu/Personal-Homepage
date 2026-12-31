# 给 Claude

双语（中文、英文）的个人主页，两个入口：《离岸》是能走的游戏，`/ashore/` 是普通网页。文字都在 `content/`，每个文件写什么见 [README.md](README.md) 的“改内容”。

## 用户说“看一下我改的”

用户在编辑页（`npm run edit`，或双击 `改内容.cmd`）里改字、留言，然后来找你。照这个顺序做：

1. **看改了什么。** `git status` 和 `git diff HEAD -- content public/covers public/posts`，新文件也要看。再看 `.edits/notes.json`（没有这个文件就是没有留言）：
   - `notes`：留言，按写在哪一页分。`talk:bookshop:keeper` 是 `content/talks/bookshop.yaml` 里的 `keeper`，`work:the-trial` 是编号 `the-trial` 的作品，其余看编号就知道。
   - `translate`：用户勾了“请 Claude 翻译”的长文章。
   - `stale`：中文改过、英文还没跟着改的句子。
2. **照留言改。** 留言没说清楚，又不好猜的，问。
3. **补英文。** 三种要补：写着 `【待译】` 的、`stale` 里的、`translate` 里的长文章。没勾的长文章不翻，网页上本来就会注明只有一种语言。译得和周围的英文一个口气；机器人和技能各有各的说法，先读它们别处的话。
4. **补编号。** 编号里是日期的（用户没想好短名），按题目提一个正式的：小写英文字母、数字、连字符。文件名、图片名和别处引用一起改。已经发布过的编号是网址，不改。
5. **不改用户写的中文。** 觉得有错字或者不通，说出来，让用户定。
6. **跑检查**（见下面）。有的测试守着旧字句，用户改了那句，测试就跟着改；别为了过测试把字改回去。
7. **说清楚**你改了什么，并单独列出这次会公开的新文章、瓶子和作品。
8. **问过再提交和推送。** 推送到 `main` 就是发布。
9. 处理完的留言，从 `.edits/notes.json` 里删掉；`stale` 和 `translate` 里做完的也删。没做的留着。

`.edits/new/` 里是用户还没按“放上去”的稿子，别碰，也别替用户放上去。`.edits/` 不进仓库。

## 写字的规矩

- 用户的真实经历，只写用户给过的，不编。
- 每条都有中文和英文。画进图里的字只用英文。
- 网页（`content/ashore.yaml`，作品里的 `plain`、`about`、`how`、`state`、`facts`）给没玩过游戏的人看：不提船、钥匙这些游戏里的东西，也不剧透。
- 对话里共用的句子和选项用 YAML 的 `&` 和 `*`。改之前看看还有谁在用。
- 游戏里已经有的编号别改，旧存档要用。

## 命令

```
npm run dev        # 开发，http://localhost:5190
npm run edit       # 编辑页，http://localhost:5190/edit/
npx tsc --noEmit   # 类型
npm test           # 单元测试
npm run build      # 构建；还有【待译】就会停下来，并说出在哪
npm run e2e        # 浏览器测试，要用显卡，会自己先构建
node scripts/check-size.mjs   # 首屏大小，先构建再跑
```

编辑页的代码在 `tools/edit/`，只在开发时有，不会进网站。
