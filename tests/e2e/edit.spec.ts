import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { DESK, PORT } from './desk.ts';

// All of them write in the same copy, one after another
test.describe.configure({ mode: 'default' });
test.use({ baseURL: `http://localhost:${PORT}` });
const git = (...a: string[]) => execFileSync('git', a, { cwd: DESK, encoding: 'utf8' }), text = (f: string) => readFileSync(join(DESK, 'content', f), 'utf8');
const changed = () => git('status', '--porcelain', '-uall').split('\n').filter(Boolean).map((l) => l.slice(3)).sort();
/** The lines that have come and gone, as git sees them. */
const lines = () => git('diff', '-U0').split('\n').filter((l) => /^[+-](?![+-])/.test(l));
test.beforeEach(() => { git('checkout', '-q', '--', '.'); git('clean', '-fdxq'); });

async function open(page: Page, at = '') { await page.goto(`/edit/#${at}`); await expect(page.getByRole('navigation')).toBeVisible(); }
const save = async (page: Page) => { await page.keyboard.press('Control+s'); await expect(page.locator('.message')).toContainText('存好了'); };
const passage = (page: Page, name: string | RegExp) => page.getByRole('region', { name, exact: true });
const PNG = (w: number, h: number) => ({ w, h });
async function picture(page: Page, { w, h }: { w: number; h: number }) {
  const data = await page.evaluate(([x, y]) => { const c = document.createElement('canvas'); c.width = x!; c.height = y!; const p = c.getContext('2d')!; p.fillStyle = '#936'; p.fillRect(0, 0, x!, y!); return c.toDataURL('image/png').split(',')[1]!; }, [w, h]);
  return { name: '我的 Photo 1.PNG', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') };
}

test('找半句话，改掉，存：文件里只有那一行变', async ({ page }) => {
  await open(page); await page.getByLabel('找一句话').fill('门很重'); await expect(page.getByRole('status').first()).toContainText('找到 1 处');
  await page.getByRole('button', { name: /门很重.*书店/ }).click();
  const box = page.getByRole('textbox', { name: '第 1 句，中文' }).first(); await expect(box).toBeFocused(); expect(await box.evaluate((e: HTMLTextAreaElement) => e.value.slice(e.selectionStart, e.selectionEnd))).toBe('门很重');
  await page.keyboard.type('门很轻'); await save(page);
  expect(lines()).toEqual(['-        zh: 门很重，合上时却没有声音。屋里是蓝的，闻起来像旧纸、胶水和雨衣。', '+        zh: 门很轻，合上时却没有声音。屋里是蓝的，闻起来像旧纸、胶水和雨衣。']);
  await expect(page.getByText('英文还没跟着改')).toBeVisible(); await page.reload(); await expect(page.getByText('英文还没跟着改')).toBeVisible();
  await page.getByRole('button', { name: '英文不用改' }).click(); await expect(page.getByText('英文还没跟着改')).toHaveCount(0); await page.reload(); await expect(page.locator('h1')).toBeVisible(); await expect(page.getByText('英文还没跟着改')).toHaveCount(0);
});
test('没存就刷新，字还在；不改就存，什么都不变；页面不跟着刷新', async ({ page }) => {
  await open(page, 'about'); await page.keyboard.press('Control+s'); await expect(page.locator('.message')).toContainText('没有要存的'); expect(changed()).toEqual([]);
  const box = page.getByRole('textbox', { name: '自我介绍，中文' }); await box.fill('写到一半'); await page.reload(); await expect(box).toHaveValue('写到一半'); expect(changed()).toEqual([]);
  await page.evaluate(() => { (window as any).same = true; }); writeFileSync(join(DESK, 'content/ui.yaml'), text('ui.yaml').replace('zh: 醒来', 'zh: 起来')); await page.waitForTimeout(700); expect(await page.evaluate(() => (window as any).same)).toBe(true); await expect(box).toHaveValue('写到一半');
});
test('近况：加、移、删，删错了放回去', async ({ page }) => {
  await open(page, 'now'); await page.getByRole('button', { name: '近况，加一条' }).click(); await expect(page.getByRole('textbox', { name: '近况第 2 条，名目，中文' })).toBeFocused();
  await page.keyboard.type('在听'); await page.getByRole('textbox', { name: '近况第 2 条，内容，中文' }).fill('海'); await page.getByRole('button', { name: '第 2 条，上移' }).click(); await expect(page.getByRole('textbox', { name: '近况第 1 条，名目，中文' })).toHaveValue('在听');
  await save(page); expect(text('now.yaml')).toMatch(/在听[\s\S]*【待译】海[\s\S]*在做/); await expect(page.getByRole('textbox', { name: '近况第 1 条，内容，英文' })).toHaveValue('');
  await page.getByRole('button', { name: '删掉第 1 条' }).click(); await expect(page.getByRole('textbox', { name: '近况第 1 条，名目，中文' })).toHaveValue('在做'); await page.getByRole('button', { name: '放回去' }).click(); await expect(page.getByRole('textbox', { name: '近况第 1 条，名目，中文' })).toHaveValue('在听');
  await page.getByRole('button', { name: '删掉第 1 条' }).click(); await save(page); expect(changed()).toEqual([]);
});
test('不让存的，在那一格旁边说为什么', async ({ page }) => {
  await open(page, 'ui'); const box = page.getByRole('textbox', { name: '{n} 只没读过，中文' }); await box.fill('没读过'); await page.keyboard.press('Control+s'); await expect(page.getByRole('alert')).toContainText('{n} 会换成数字，不能删掉'); expect(changed()).toEqual([]);
  await page.goto('/edit/#work:the-trial'); await page.reload(); await page.getByRole('textbox', { name: '年份' }).fill('二零'); await page.keyboard.press('Control+s'); await expect(page.locator('.message')).toContainText('还没存：有 2 处'); await expect(page.getByRole('alert')).toBeVisible();
});
test('对话：加一句、加一个选项、新写一段，游戏里走得到', async ({ page, context }) => {
  await open(page, 'talk:bookshop:coat'); const start = passage(page, '开头');
  await start.getByRole('button', { name: '＋ 加一句' }).click(); await page.keyboard.type('口袋里有一张票。'); await start.getByLabel(/句，谁说/).last().selectOption({ label: '索引' });
  await start.getByRole('button', { name: '＋ 加一个选项' }).click(); await page.keyboard.type('看看那张票。'); await start.getByLabel(/个选项，接到/).last().selectOption({ label: '＋ 新写一段' });
  const next = passage(page, '选了“看看那张票。”以后'); await expect(next.getByRole('textbox', { name: '第 1 句，中文' })).toBeFocused(); await page.keyboard.type('票上没有日期。'); await save(page);
  expect(changed()).toEqual(['content/talks/bookshop.yaml']); expect(text('talks/bookshop.yaml')).toMatch(/who: index\n {8}zh: 口袋里有一张票。\n {8}en: 【待译】口袋里有一张票。/);
  const [play] = await Promise.all([context.waitForEvent('page'), page.getByRole('button', { name: '从这里演：开头' }).click()]);
  await expect(play.locator('.log, [role=log]').first()).toBeVisible(); const until = (what: Locator) => expect(async () => { if (!await what.isVisible()) await play.keyboard.press('Space'); await expect(what).toBeVisible({ timeout: 100 }); }).toPass({ intervals: [50] });
  const say = play.getByRole('button', { name: /看看那张票/ }); await until(say); await say.click(); await until(play.getByText('票上没有日期。')); expect(await play.evaluate(() => localStorage.getItem('offshore.v1'))).toBeNull(); await play.close();
});
test('共用的选项：改字处处变，删只影响这一段；整组共用、特殊选项都标出来', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const start = passage(page, '开头'), look = passage(page, /打量它/);
  await expect(start.getByText(/这一组选项和“和索引说过话以后，代替开头”共用/)).toBeVisible(); await expect(look.getByText('5 处共用，改字都会变').first()).toBeVisible();
  await look.getByRole('textbox', { name: '第 1 个选项，中文' }).fill('“谁的店？”'); await expect(start.getByRole('textbox', { name: '第 3 个选项，中文' })).toHaveValue('“谁的店？”');
  await look.getByRole('button', { name: '删掉第 1 个选项' }).click(); await expect(start.getByRole('textbox', { name: '第 3 个选项，中文' })).toHaveValue('“谁的店？”'); await save(page); expect(text('talks/bookshop.yaml').match(/“谁的店？”/g)).toHaveLength(1);
  await open(page, 'talk:record-shop:keeper'); const gives = page.locator('.choice', { has: page.locator('.effect', { hasText: '拿到唱片店的钥匙' }) }).first(); await expect(gives).toBeVisible(); await expect(gives.locator('select')).toHaveCount(0); await expect(gives.getByRole('button', { name: /删掉/ })).toBeDisabled();
});
test('作品：自动生成的段落只看；没写对话的能开始写', async ({ page }) => {
  await open(page, 'work:failure-of-the-form'); const made = passage(page, '选了“看摘要。”以后'); await expect(made.getByText('网站自己写的')).toBeVisible(); await expect(made.getByRole('textbox')).toHaveCount(0);
  await page.goto('/edit/#new:work'); await page.getByLabel('类型').selectOption({ label: '视觉小说' }); await page.getByRole('textbox', { name: '标题，中文' }).fill('新的一部'); await page.getByRole('textbox', { name: '标题，英文' }).fill('A New One');
  await page.getByRole('button', { name: '加进去' }).click(); await expect(page.getByRole('alert')).toBeVisible(); await page.getByRole('textbox', { name: '作者' }).fill('某社'); await page.getByRole('textbox', { name: '一句介绍，中文' }).fill('很长的一个夏天。'); await page.getByRole('button', { name: '加进去' }).click();
  await expect(page.getByRole('heading', { level: 1, name: '新的一部' })).toBeVisible(); expect(text('works/game-7-a-new-one.yaml')).toMatch(/room: arcade\nwall: novels\nfeatured: false/);
  await page.getByRole('button', { name: '开始写对话' }).click(); await expect(passage(page, '开头').getByRole('textbox', { name: '第 1 句，中文' })).toHaveValue('很长的一个夏天。'); await passage(page, '开头').getByRole('textbox', { name: '第 1 句，中文' }).fill('蝉在叫。'); await save(page); expect(text('works/game-7-a-new-one.yaml')).toMatch(/talk:\n {2}start:/);
  await page.goto('/ashore/arcade/'); await expect(page.getByText('新的一部').first()).toBeAttached();
});
test('换封面：缩小、存成 JPG，存了才进网站', async ({ page }) => {
  await open(page, 'work:the-trial'); await page.getByLabel('审判的封面').setInputFiles(await picture(page, PNG(2400, 1800))); await expect(page.getByRole('img', { name: '审判的封面' })).toBeVisible(); expect(readdirSync(join(DESK, 'public/covers')).filter((f) => f.startsWith('the-trial'))).toEqual([]);
  expect(await page.getByRole('img', { name: '审判的封面' }).evaluate((e: HTMLImageElement) => [e.naturalWidth, e.naturalHeight])).toEqual([1200, 900]); await save(page); expect([...readFileSync(join(DESK, 'public/covers/the-trial.jpg')).subarray(0, 2)]).toEqual([0xff, 0xd8]);
  await page.getByLabel('审判的封面').setInputFiles({ name: 'x.png', mimeType: 'image/png', buffer: Buffer.from('not a picture') }); await expect(page.getByText('这个文件不是图片')).toBeVisible();
});
test('新文章：写到一半不进网站，放上去才进；图片、短名、请翻译', async ({ page }) => {
  await open(page); await page.locator('summary', { hasText: /^文章/ }).click(); await page.getByRole('button', { name: '＋ 写一篇文章' }).click(); await page.getByRole('textbox', { name: '题目，中文' }).fill('雨天'); await page.getByRole('textbox', { name: '正文，中文' }).fill('下了一整天。\n\n第二段。');
  await page.getByLabel('插一张图').setInputFiles(await picture(page, PNG(300, 200))); await expect(page.getByRole('textbox', { name: '正文，中文' })).toHaveValue(/!\[写一句图里是什么\]\(photo-1\.jpg\)/); await page.getByLabel('请 Claude 翻译另一种语言').check(); await page.waitForTimeout(600); expect(changed()).toEqual([]);
  await page.reload(); await expect(page.getByRole('heading', { level: 1, name: '雨天' })).toBeVisible(); await page.getByRole('textbox', { name: '英文短名' }).fill('rules'); await page.getByRole('button', { name: '放上去' }).click(); await expect(page.getByRole('alert')).toContainText('用过了'); await page.getByRole('textbox', { name: '英文短名' }).fill('rainy-days'); await page.getByRole('button', { name: '放上去' }).click();
  await expect(page.getByText('还没有英文版')).toBeVisible(); expect(changed()).toEqual(['content/posts/rainy-days.zh.md', 'public/posts/photo-1.jpg']); expect(text('posts/rainy-days.zh.md')).toMatch(/^---\ntitle:\n {2}zh: 雨天\n {2}en: 【待译】雨天\ndate: \d{4}-\d\d-\d\d\n---\n/); await expect(page.getByLabel('请 Claude 翻译另一种语言')).toBeChecked(); expect(existsSync(join(DESK, '.edits/new'))).toBe(true); expect(readdirSync(join(DESK, '.edits/new'))).toEqual([]);
  await page.getByRole('button', { name: '写一份英文' }).click(); await page.getByRole('textbox', { name: '英文正文' }).fill('It rained all day.'); await page.getByRole('button', { name: '放进网站' }).click(); await expect(page.getByRole('textbox', { name: '题目，英文' })).toHaveCount(1); await expect.poll(() => existsSync(join(DESK, 'content/posts/rainy-days.en.md'))).toBe(true); await expect(page.getByText('还没有英文版')).toHaveCount(0); expect(text('posts/rainy-days.en.md')).toMatch(/en: 【待译】雨天[\s\S]*It rained all day\.\n$/);
  await page.getByRole('textbox', { name: '题目，英文' }).fill('Rainy Days'); await save(page); for (const l of ['zh', 'en']) expect(text(`posts/rainy-days.${l}.md`)).toContain('en: Rainy Days');
});
test('留言：存得下，目录有记号，清空就没了', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); await page.getByRole('textbox', { name: '留言给 Claude' }).fill('这里加一个选项'); await expect(page.getByRole('link', { name: '索引' })).toContainText('有留言'); await page.waitForTimeout(600); expect(JSON.parse(readFileSync(join(DESK, '.edits/notes.json'), 'utf8')).notes).toEqual({ 'talk:bookshop:keeper': '这里加一个选项' });
  await page.reload(); await expect(page.getByRole('textbox', { name: '留言给 Claude' })).toHaveValue('这里加一个选项'); await page.getByRole('textbox', { name: '留言给 Claude' }).fill(''); await page.waitForTimeout(600); expect(JSON.parse(readFileSync(join(DESK, '.edits/notes.json'), 'utf8')).notes).toEqual({}); expect(changed()).toEqual([]);
});
test('别人先改了：接得上就接，接不上的并排给选', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const one = passage(page, '开头').getByRole('textbox', { name: '第 1 句，中文' }), out = (a: string, b: string) => writeFileSync(join(DESK, 'content/talks/bookshop.yaml'), text('talks/bookshop.yaml').replace(a, b));
  await one.fill('我的。'); out('姓名？……', '名字？……'); await save(page); expect(text('talks/bookshop.yaml')).toMatch(/我的。[\s\S]*名字？……/);
  await one.fill('我又改了。'); out('zh: 我的。', 'zh: 别人的。'); await page.keyboard.press('Control+s'); const clash = page.getByRole('region', { name: '撞上了' }); await expect(clash).toContainText('我又改了。'); await expect(clash).toContainText('别人的。'); expect(text('talks/bookshop.yaml')).toContain('别人的。');
  await clash.getByRole('button', { name: '用我写的' }).click(); await save(page); expect(text('talks/bookshop.yaml')).toContain('zh: 我又改了。');
});
test('我改了什么：一处一处对照，还原以后和原来一个字节都不差', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const start = passage(page, '开头'); await start.getByRole('textbox', { name: '第 1 句，中文' }).fill('改过。'); await start.getByRole('button', { name: '删掉第 3 个选项' }).click(); await start.getByRole('button', { name: '＋ 加一句' }).click(); await page.keyboard.type('多一句。'); await save(page);
  await page.getByRole('button', { name: '我改了什么' }).click(); const list = page.locator('.change'); await expect(list).toHaveCount(3); await expect(list.first()).toContainText('门很重'); await expect(list.first()).toContainText('改过。'); await expect(page.locator('.changes')).not.toContainText(/yaml|keeper|choices/);
  for (let n = 3; n; n--) { await list.first().getByRole('button', { name: /还原/ }).click(); await expect(list).toHaveCount(n - 1); } await save(page); expect(changed()).toEqual([]);
});
test('文件写坏了也打得开', async ({ page }) => {
  writeFileSync(join(DESK, 'content/ui.yaml'), 'a: "没有关上\n'); await open(page, 'talk:bookshop:keeper'); await expect(page.getByText('有个文件写坏了，请让 Claude 看一下')).toBeVisible(); await passage(page, '开头').getByRole('textbox', { name: '第 1 句，中文' }).fill('还能存。'); await save(page);
});
test('只用键盘；对比度和读屏；不横向滚动', async ({ page }) => {
  await open(page); await page.getByLabel('找一句话').focus(); await page.keyboard.type('门很重'); await page.keyboard.press('Enter'); await expect(page.getByRole('textbox', { name: '第 1 句，中文' }).first()).toBeFocused(); await page.keyboard.press('End'); await page.keyboard.press('Enter'); await page.keyboard.type('。'); await save(page); expect(lines()).toHaveLength(2);
  await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await expect(page.getByRole('button', { name: '第 1 句，下移' }).first().or(page.getByRole('button', { name: '第 1 句，上移' }).first()).first()).toBeAttached();
  await passage(page, '开头').getByRole('button', { name: '第 1 句，下移' }).focus(); await page.keyboard.press('Enter'); await expect(passage(page, '开头').getByRole('button', { name: '第 2 句，下移' })).toBeFocused();
  for (const at of ['', 'talk:bookshop:keeper', 'work:the-trial', 'about', 'now', 'ui', 'skills', 'things', 'bottle:introduction', 'paper:self-control', 'changes', 'new:work', 'me']) {
    await page.goto(`/edit/#${at}`); await expect(page.locator('h1')).toBeVisible();
    for (const width of [1280, 1024]) { await page.setViewportSize({ width, height: 800 }); expect(await page.evaluate(() => { const m = document.querySelector('main')!; return [document.documentElement.scrollWidth - innerWidth, m.scrollWidth - m.clientWidth]; }), `${at} ${width}`).toEqual([0, 0]); }
    if (at !== 'ui') expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => `${at} ${v.id} ${v.nodes[0]?.html.slice(0, 120)}`)).toEqual([]);
  }
});
test('长文字写到最后按回车，能接着写新的一段', async ({ page }) => {
  for (const [at, name, f] of [['bottle:introduction', '正文，中文', 'bottles/01-introduction.yaml'], ['paper:self-control', '英文正文', 'papers/self-control.en.md'], ['about', '自我介绍，中文', 'about.yaml']] as const) {
    await open(page, at); await page.reload(); const box = page.getByRole('textbox', { name, exact: true }), was = await box.inputValue(); await box.focus(); await page.keyboard.press('Control+End'); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.keyboard.type('新的一段。'); await expect(box).toHaveValue(`${was}\n\n新的一段。`);
    await save(page); await page.keyboard.press('Enter'); await page.keyboard.press('Enter'); await page.keyboard.type('又一段。'); await expect(box).toHaveValue(`${was}\n\n新的一段。\n\n又一段。`); await save(page); expect(text(f)).toMatch(/\n *新的一段。\n\n *又一段。\n(?!\n)/);
  }
});
const line = (zh: string) => writeFileSync(join(DESK, 'content/talks/bookshop.yaml'), text('talks/bookshop.yaml').replace(/( {6}- who: \w+\n {8}zh: 门很重)/, `      - who: narr\n        zh: ${zh}\n        en: Put in\n$1`));
test('写到一半，Claude 在前面加了一句：回来接着打，还在原来那句里', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const start = passage(page, '开头'); await start.getByRole('textbox', { name: '第 2 句，中文' }).fill('我正在写'); line('插进来的。'); await page.evaluate(() => dispatchEvent(new Event('focus')));
  await expect(start.getByRole('textbox', { name: '第 1 句，中文' })).toHaveValue('插进来的。'); await expect(start.getByRole('textbox', { name: '第 3 句，中文' })).toBeFocused(); await page.keyboard.type('的后半句'); await expect(start.getByRole('textbox', { name: '第 3 句，中文' })).toHaveValue('我正在写的后半句'); await expect(start.getByRole('textbox', { name: '第 2 句，中文' })).toHaveValue(/^门很重/);
});
test('没存的字，Claude 给文件换了名：页面跟过去，字还在', async ({ page }) => {
  await open(page, 'bottle:introduction'); await page.getByRole('textbox', { name: '题目，中文' }).fill('没存的题目'); git('mv', 'content/bottles/01-introduction.yaml', 'content/bottles/01-hello.yaml'); writeFileSync(join(DESK, 'content/bottles/01-hello.yaml'), text('bottles/01-hello.yaml').replace('id: introduction', 'id: hello'));
  await page.evaluate(() => dispatchEvent(new Event('focus'))); await expect(page).toHaveURL(/#bottle:hello$/); await expect(page.getByRole('textbox', { name: '题目，中文' })).toHaveValue('没存的题目'); git('reset', '-q', '--hard');
});
test('没写完的都还在：加作品的表单、关掉的标签页；丢掉的能放回去', async ({ page, context }) => {
  await open(page, 'new:work'); await page.getByRole('textbox', { name: '标题，中文' }).fill('写了一半'); await page.goto('/edit/#me'); await page.goto('/edit/#new:work'); await expect(page.getByRole('textbox', { name: '标题，中文' })).toHaveValue('写了一半'); await page.reload(); await expect(page.getByRole('textbox', { name: '标题，中文' })).toHaveValue('写了一半');
  await open(page, 'paper:self-control'); await page.getByRole('button', { name: '写一份中文' }).click(); await page.getByRole('textbox', { name: '中文正文' }).fill('很长的一篇'); await page.getByRole('button', { name: '不要了' }).click(); await page.getByRole('button', { name: '放回去' }).click(); await expect(page.getByRole('textbox', { name: '中文正文' })).toHaveValue('很长的一篇');
  const two = await context.newPage(); await open(two, 'about'); await two.getByRole('textbox', { name: '自我介绍，中文' }).fill('另一页写的'); await open(page, 'about'); await page.reload(); await expect(page.getByRole('textbox', { name: '自我介绍，中文' })).not.toHaveValue('另一页写的'); await page.getByRole('textbox', { name: '做什么的，中文' }).fill('写字的'); await save(page); await two.close();
  await page.reload(); await expect(page.getByRole('textbox', { name: '自我介绍，中文' })).toHaveValue('另一页写的'); await expect(page.getByRole('textbox', { name: '做什么的，中文' })).toHaveValue('写字的');
});
test('共用的选项改去处，只改这一段；误开的新段自己收走，写了字的能删', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const start = passage(page, '开头'), look = passage(page, /打量它/), to = (r: Locator, n: number) => r.getByLabel(`第 ${n} 个选项，接到`), was = await to(start, 3).inputValue(); await to(look, 1).selectOption({ label: '结束' }); expect(await to(start, 3).inputValue()).toBe(was); await expect(page.locator('.message')).toContainText('只改了这一段');
  const all = await page.locator('.passage').count(); await to(look, 1).selectOption({ label: '＋ 新写一段' }); await expect(page.locator('.passage')).toHaveCount(all + 1); await to(passage(page, /打量它/), 1).selectOption({ label: '结束' }); await expect(page.locator('.passage')).toHaveCount(all);
  await to(look, 1).selectOption({ label: '＋ 新写一段' }); await page.keyboard.type('多余的。'); await to(look, 1).selectOption({ label: '结束' }); await page.getByRole('button', { name: '删掉这一段' }).click(); await expect(page.locator('.passage')).toHaveCount(all); await expect(page.getByRole('button', { name: '放回去' })).toBeFocused(); await save(page);
});
test('撞上的那句已经没了：说清楚是哪里，不让写错地方；说话人和去处都是人话', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const start = passage(page, '开头'), was = await start.getByRole('textbox', { name: '第 2 句，中文' }).inputValue(); await start.getByRole('textbox', { name: '第 2 句，中文' }).fill('我的。');
  const t = text('talks/bookshop.yaml'), i = t.indexOf(`        zh: ${was}`); writeFileSync(join(DESK, 'content/talks/bookshop.yaml'), t.slice(0, t.lastIndexOf('      - ', i)) + t.slice(t.indexOf('      - ', i))); await page.keyboard.press('Control+s');
  const clash = page.getByRole('region', { name: '撞上了' }); await expect(clash).toContainText('原来那一处已经没有了'); await expect(clash).toContainText(/索引 › 开头 › 说的话/); await expect(clash.getByRole('button', { name: '用我写的' })).toHaveCount(0); await clash.getByRole('button', { name: '不用了' }).click(); await expect(clash).toHaveCount(0);
  await start.getByLabel('第 1 句，谁说').selectOption({ label: '你' }); await page.getByRole('button', { name: '我改了什么' }).click(); await expect(page.locator('.changes')).toContainText('旁白'); await expect(page.locator('.changes')).not.toContainText(/narr|you\b|true/);
});
test('光标在句子中间、在最后一句：前面加了一句以后，还在原来的字后面', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const start = passage(page, '开头'), all = await start.getByRole('textbox', { name: /^第 \d+ 句，中文$/ }).count(), said = (n: number) => start.getByRole('textbox', { name: `第 ${n} 句，中文` });
  for (const [round, n] of [3, all + 1].entries()) {
    const was = await said(n).inputValue(); await said(n).focus(); await said(n).evaluate((e: HTMLTextAreaElement) => e.setSelectionRange(3, 3)); line(`插进来的${round}。`); await page.evaluate(() => dispatchEvent(new Event('focus')));
    await expect(said(n + 1)).toHaveValue(was); await expect(said(n + 1)).toBeFocused(); await page.keyboard.type('着'); await expect(said(n + 1)).toHaveValue(`${was.slice(0, 3)}着${was.slice(3)}`);
  }
});
test('共用的选项：存、删、移以后，光标还在这一段', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const back = passage(page, /代替开头/), first = back.getByRole('textbox', { name: '第 1 个选项，中文' }); await first.click(); await page.keyboard.press('End'); await page.keyboard.type('嗯'); await save(page); await expect(first).toBeFocused();
  await back.getByRole('button', { name: '第 1 个选项，下移' }).click(); await expect(back.getByRole('button', { name: '第 2 个选项，下移' })).toBeFocused();
  await back.getByRole('button', { name: /^删掉第 \d+ 个选项$/ }).and(page.locator(':enabled')).first().click(); await expect(back.locator(':focus')).toHaveCount(1);
  await back.getByRole('button', { name: '＋ 加一个选项' }).click(); await expect(back.locator('textarea:focus')).toHaveCount(1);
});
test('新的一段里只写了选项：改了去处也不收走', async ({ page }) => {
  await open(page, 'talk:bookshop:keeper'); const look = passage(page, /打量它/), to = look.getByLabel('第 1 个选项，接到'), all = await page.locator('.passage').count(), next = page.locator('.passage').last();
  await to.selectOption({ label: '＋ 新写一段' }); await expect(page.locator('.passage')).toHaveCount(all + 1); await next.getByRole('button', { name: '＋ 加一个选项' }).click(); await page.keyboard.type('写好的选项'); await to.selectOption({ label: '结束' });
  await expect(page.locator('.passage')).toHaveCount(all + 1); await expect(next.getByRole('textbox', { name: '第 2 个选项，中文' })).toHaveValue('写好的选项'); await expect(next.getByRole('button', { name: '删掉这一段' })).toBeVisible();
});
