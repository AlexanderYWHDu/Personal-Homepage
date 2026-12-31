import { expect, test, type Page } from '@playwright/test';
import { articles } from '../../src/ashore/articles.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

// The front page goes over to the visitor's language only for those who come from elsewhere
const INSIDE = { referer: 'http://localhost:5191/' };
const site = validate(readContentDir('content')).content!;

test.describe('没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('打得开，换语言停在同一页，去岛上是游戏的标题页', async ({ page }) => {
    await page.goto('/ashore/'); await expect(page.locator('h1')).toHaveText(/^靠岸/); await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.getByRole('link', { name: '去岛上' })).toHaveJSProperty('href', 'http://localhost:5191/?lang=zh');
    await page.getByRole('link', { name: 'English' }).click(); await expect(page).toHaveURL(/\/ashore\/en\/$/); await expect(page.locator('h1')).toHaveText(/^Ashore/);
    await page.getByRole('link', { name: '中文' }).click(); await expect(page).toHaveURL(/5191\/ashore\/$/);
  });
});
test('脚本里没有 3D，也没有内容；样式和字体都到了', async ({ page }) => {
  const got: { url: string; text: string }[] = [], bad: string[] = [];
  page.on('response', async (r) => { if (r.status() >= 400) bad.push(r.url()); if (/\.js$/.test(r.url())) got.push({ url: r.url(), text: await r.text() }); }); page.on('pageerror', (e) => bad.push(e.message));
  await page.goto('/ashore/', { waitUntil: 'networkidle' });
  expect(got.length).toBeGreaterThan(0); for (const o of got) expect(o.text, o.url).not.toMatch(/WebGLRenderer|koibito-e/);
  expect(bad).toEqual([]); expect(await page.evaluate(() => [...document.fonts].some((f) => f.status === 'loaded' && /Noto Serif SC/.test(f.family)))).toBe(true);
});

const STRESS = 'http://localhost:5194', ROOMS = ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room'];
const COUNTS = Object.fromEntries(ROOMS.map((id) => [id, site.works.filter((w) => w.room === id).length]));
const shown = (page: Page) => page.locator('[data-work]:visible'), title = (page: Page) => shown(page).locator('h2');
const picks = (page: Page) => page.locator('[data-pick]'), nowPicked = (page: Page) => page.locator('[data-pick][aria-current]');
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const inView = (page: Page) => expect.poll(() => title(page).evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })).toBe(true);

test.describe('房间页，没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('每间房的作品一件不少，曲子有原生播放器', async ({ page }) => {
    for (const id of ROOMS) { await page.goto(`/ashore/${id}/`); await expect(shown(page), id).toHaveCount(COUNTS[id]!); }
    await expect(page.locator('audio:visible')).toHaveCount(site.tracks.length);
  });
});
test('点哪件看哪件，网址跟着变，刷新还在；后退离开这一页', async ({ page }) => {
  await page.goto('/ashore/'); await page.goto('/ashore/record-shop/'); await expect(shown(page)).toHaveCount(1); await expect(title(page)).toHaveText('恋人へ'); expect(new URL(page.url()).hash).toBe('');
  await picks(page).nth(1).click(); await expect(shown(page)).toHaveCount(1); await expect(title(page)).toHaveText('Ants From Up There'); await expect(page).toHaveURL(/#ants-from-up-there$/); await expect(nowPicked(page)).toHaveCount(1);
  await page.reload(); await expect(title(page)).toHaveText('Ants From Up There');
  await picks(page).nth(2).click(); await page.goBack(); await expect(page).toHaveURL(/\/ashore\/$/);
});
test('方向键换一件，焦点跟着走；回车把焦点交给标题', async ({ page }) => {
  await page.goto('/ashore/bookshop/'); await page.keyboard.press('ArrowRight'); await expect(page).toHaveURL(/#vipers-tangle$/);        // nothing has the focus yet
  await picks(page).nth(1).focus(); await page.keyboard.press('ArrowDown'); await expect(picks(page).nth(2)).toBeFocused(); await expect(shown(page)).toHaveAttribute('data-work', 'crime-and-punishment');
  await page.keyboard.press('Home'); await expect(picks(page).first()).toBeFocused(); await page.keyboard.press('Enter'); await expect(title(page)).toBeFocused();
});
test('链接里的编号不认识，停在第一件，没有报错；认识的就是那一件，换语言还是它', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message));
  await page.goto('/ashore/record-shop/#no-such'); await expect(shown(page)).toHaveAttribute('data-work', 'koibito-e');
  await page.goto('/ashore/'); await page.goto('/ashore/record-shop/#the-unattended'); await expect(shown(page)).toHaveAttribute('data-work', 'the-unattended');
  await page.getByRole('link', { name: 'English' }).click(); await expect(page).toHaveURL(/\/en\/record-shop\/#the-unattended$/); await expect(shown(page)).toHaveAttribute('data-work', 'the-unattended'); expect(bad).toEqual([]);
});
test('曲子能放、能停、能拖；换一首时上一首停下', async ({ page }) => {
  await page.goto('/ashore/composition-room/'); const row = (i: number) => page.locator('[data-track]').nth(i);
  await row(0).getByRole('button', { name: /^播放/ }).click(); await expect(row(0).getByRole('slider')).toBeVisible(); await expect(row(0).getByRole('button')).toHaveAccessibleName(/^暂停/);
  await row(0).getByRole('slider').fill('60'); await expect(row(0).locator('.far span')).toHaveText(/^1:0/);
  await row(1).getByRole('button').click(); await expect(row(1).getByRole('slider')).toBeVisible(); await expect(row(0).getByRole('slider')).toBeHidden(); await expect(row(0).getByRole('button')).toHaveAccessibleName(/^播放/);
  await row(1).getByRole('button').click(); await expect(row(1).getByRole('button')).toHaveAccessibleName(/^播放/);
});
test('曲子拿不到时说一句，再按还能再试', async ({ page }) => {
  let block = true; await page.route('**/*.mp3', (r) => (block ? r.abort() : r.continue())); await page.goto('/ashore/composition-room/'); const row = page.locator('[data-track]').first();
  await row.getByRole('button').click(); await expect(row.getByRole('status')).toHaveText('放不出来'); block = false; await row.getByRole('button').click(); await expect(row.getByRole('slider')).toBeVisible(); await expect(row.getByRole('status')).toHaveText('');
});
const beat = (page: Page) => page.locator('.rest').evaluate((e) => getComputedStyle(e).animationName);
test('放曲子时休止打拍子，换一首接着打；暂停、放完、断了都停下', async ({ page }) => {
  let block = false; await page.route('**/*.mp3', (r) => (block ? r.abort() : r.continue())); await page.goto('/ashore/composition-room/'); const row = (i: number) => page.locator('[data-track]').nth(i), button = (i: number) => row(i).getByRole('button'), bar = (i: number) => row(i).getByRole('slider');
  await expect(page.getByRole('img', { name: '休止' })).toBeVisible(); expect(await beat(page)).toBe('none');
  await button(0).click(); await expect(bar(0)).toBeVisible(); await expect.poll(() => beat(page)).toBe('beat'); await button(1).click(); await expect(bar(1)).toBeVisible(); await expect.poll(() => beat(page)).toBe('beat');
  await button(1).click(); await expect.poll(() => beat(page)).toBe('none'); await button(1).click(); await expect.poll(() => beat(page)).toBe('beat');
  await bar(1).fill((await bar(1).getAttribute('max'))!); await expect.poll(() => beat(page)).toBe('none');
  block = true; await button(2).click(); await expect(row(2).getByRole('status')).toHaveText('放不出来'); expect(await beat(page)).toBe('none');
});
/** Lets a test reach the sound, which is nowhere in the page. */
const hear = (page: Page) => page.addInitScript(() => { const w = window as unknown as { sound: HTMLAudioElement }, Plain = window.Audio; window.Audio = class extends Plain { constructor() { super(); w.sound = this; } } as typeof Audio; });
const sound = (page: Page, does: 'pause' | 'play') => page.evaluate((d) => { void (window as unknown as { sound: HTMLAudioElement }).sound[d](); }, does);
test('耳机上按了暂停，休止也停，按钮跟着变，再点一下就接着放；耳机上按播放也一样', async ({ page }) => {
  await hear(page); await page.goto('/ashore/composition-room/'); const button = page.locator('[data-track]').first().getByRole('button');
  await button.click(); await expect.poll(() => beat(page)).toBe('beat'); await sound(page, 'pause'); await expect.poll(() => beat(page)).toBe('none'); await expect(button).toHaveAccessibleName(/^播放/);
  await button.click(); await expect.poll(() => beat(page)).toBe('beat'); await expect(button).toHaveAccessibleName(/^暂停/);
  await sound(page, 'pause'); await expect(button).toHaveAccessibleName(/^播放/); await sound(page, 'play'); await expect(button).toHaveAccessibleName(/^暂停/); await expect.poll(() => beat(page)).toBe('beat');
});
test('曲子还没读到，休止先不打拍子', async ({ page }) => {
  let go = () => {}; const held = new Promise<void>((ok) => { go = ok; }); await page.route('**/*.mp3', async (r) => { await held; await r.continue(); }); await page.goto('/ashore/composition-room/');
  await page.locator('[data-track]').first().getByRole('button').click(); await page.waitForTimeout(300); expect(await beat(page)).toBe('none'); go(); await expect.poll(() => beat(page)).toBe('beat');
});
test('一首曲子都没有，休止还在', async ({ page }) => { await page.goto(`${STRESS}/ashore/composition-room/`); await expect(page.getByText('还空着')).toBeVisible(); await expect(page.getByRole('img', { name: '休止' })).toBeVisible(); });
test.describe('手机', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('点了一件，细看滚进屏幕；带编号的链接也一样', async ({ page }) => {
    await page.goto('/ashore/arcade/'); await picks(page).last().click(); await expect(shown(page)).toHaveAttribute('data-work', 'muse-dash'); await inView(page);
    await page.goto('/ashore/'); await page.goto('/ashore/arcade/#rewrite'); await inView(page);
  });
  test('顶栏收成菜单，键盘打得开、关得掉；当前的房间标出来', async ({ page }) => {
    await page.goto('/ashore/bookshop/'); const menu = page.locator('details.menu summary'), links = page.getByRole('navigation', { name: '菜单' }).getByRole('link');
    await expect(links).toHaveCount(0); await menu.focus(); await page.keyboard.press('Enter'); await expect(links).toHaveCount(12); await expect(page.locator('.menu [aria-current=page]')).toHaveText('书店');
    await page.keyboard.press('Escape'); await expect(links).toHaveCount(0); await expect(menu).toBeFocused();
  });
});
for (const width of [390, 1280]) test(`二十件、很长的名字、没有作者和外链、扁的和高的封面都放得下，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const lang of ['', 'en/']) {
    await page.goto(`${STRESS}/ashore/${lang}record-shop/`); await expect(picks(page)).toHaveCount(20);
    for (const id of ['spare-1', 'spare-2', 'spare-3', 'spare-4', 'spare-17']) {
      await page.goto(`${STRESS}/ashore/${lang}record-shop/#${id}`); await expect(shown(page), id).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0);
      const real = shown(page).locator('img.cover'), ratio = { 'spare-3': 2, 'spare-4': 1 / 3 }[id];
      if (ratio) await expect.poll(() => real.evaluate((e: HTMLImageElement) => { const s = getComputedStyle(e); return e.naturalWidth && (s.objectFit === 'contain' || Math.abs(e.clientWidth / e.clientHeight - e.naturalWidth / e.naturalHeight) < 0.02); })).toBe(true);
    }
  }
  await page.goto(`${STRESS}/ashore/composition-room/`); await expect(page.locator('main')).toContainText('还空着'); expect(await wide(page)).toBeLessThanOrEqual(0);
});

const cell = (page: Page, id: string) => page.locator(`.cell[data-room=${id}]`);
const box = async (page: Page, sel: string) => (await page.locator(sel).first().boundingBox())!;
test('首页：八间房都点得到，上下对齐，名字和件数一直看得见', async ({ page }) => {
  for (const lang of ['', 'en/']) {
    await page.goto(`/ashore/${lang}`, INSIDE); await expect(page.locator('.cell')).toHaveCount(8); await expect(page.locator('.plate:visible')).toHaveCount(8); await expect(page.locator('h1')).toBeVisible();
    for (let i = 0; i < 4; i++) { const [up, down] = [(await cell(page, ROOMS[i]!).boundingBox())!, (await cell(page, ROOMS[i + 4]!).boundingBox())!]; expect(Math.abs(up.x - down.x)).toBeLessThanOrEqual(1); expect(down.y).toBeGreaterThan(up.y + up.height); }
    expect(await wide(page)).toBeLessThanOrEqual(0);
  }
  await cell(page, 'anime-room').click(); await expect(page).toHaveURL(/\/ashore\/en\/anime-room\/$/);
});
test('首页：键盘走到一间，灯亮，说出那句话，整句放得下，不挡名牌', async ({ page }) => {
  for (const [lang, width] of [['', 1280], ['en/', 1280], ['en/', 900]] as const) {
    await page.setViewportSize({ width, height: 800 }); await page.goto(`/ashore/${lang}`, INSIDE);
    for (const id of ROOMS) {
      const c = cell(page, id), says = c.locator('.says'); await expect(says).toBeHidden(); const dark = await c.locator('img').evaluate((e) => getComputedStyle(e).filter); await c.focus(); await expect(says).toBeVisible();
      await expect.poll(() => c.locator('img').evaluate((e) => getComputedStyle(e).filter)).not.toBe(dark);
      const [a, b] = [(await says.boundingBox())!, (await c.locator('.plate').boundingBox())!]; expect(a.y + a.height, `${lang}${id}`).toBeLessThanOrEqual(b.y); expect(a.y).toBeGreaterThanOrEqual(0); expect(a.x).toBeGreaterThanOrEqual(0); expect(a.x + a.width).toBeLessThanOrEqual(width);
    }
  }
});
test.describe('触屏', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('首页：灯都亮着，没有那句话；一行两间，地上四间都在水面上', async ({ page }) => {
    await page.goto('/ashore/'); await expect(page.locator('.says:visible')).toHaveCount(0); for (const f of await page.locator('.cell img').evaluateAll((l) => l.map((e) => getComputedStyle(e).filter))) expect(f).toBe('none');
    const at = await Promise.all(ROOMS.map(async (id) => (await cell(page, id).boundingBox())!)); expect(at[0]!.y).toBe(at[1]!.y); expect(at[2]!.y).toBeGreaterThan(at[0]!.y); const water = (await box(page, '.below')).y; expect(at[3]!.y + at[3]!.height).toBeLessThanOrEqual(water); expect(at[4]!.y).toBeGreaterThan(water); expect(await wide(page)).toBeLessThanOrEqual(0);
    await expect(page.getByRole('link', { name: '关于我' })).toBeVisible();
  });
});
test('随手翻到每次不同，点了去那一件；编曲间的电脑能放', async ({ page }) => {
  await page.goto('/ashore/'); let last = '';
  for (let i = 0; i < 5; i++) { await expect(page.locator('[data-leaf]:visible')).toHaveCount(1); const now = (await page.locator('[data-leaf]:visible a').getAttribute('href'))!; expect(now).not.toBe(last); last = now; await page.reload(); }
  await expect(page.locator('[data-track]:visible')).toHaveCount(1); await page.locator('[data-track]:visible button').click(); await expect(page.locator('[data-track]:visible').getByRole('slider')).toBeVisible();
  const leaf = page.locator('[data-leaf]:visible a'), id = new URL(await leaf.evaluate((e: HTMLAnchorElement) => e.href)).hash.slice(1); await leaf.click(); await expect(shown(page)).toHaveAttribute('data-work', id);
});
test('点亮过的房间有一盏小灯；没玩过、存档坏了都没有；存档原样不动', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message)); await page.goto('/ashore/'); await expect(page.locator('.lamp:visible')).toHaveCount(0);
  const put = (s: string) => page.evaluate((v) => localStorage.setItem('offshore.v1', v), s), good = JSON.stringify({ v: 1, started: true, keys: ['arcade-key', 'fore-key', 'record-shop-key'] });
  await put(good); await page.reload(); await expect(page.locator('.lamp:visible')).toHaveCount(2); await expect(cell(page, 'arcade').locator('.lamp')).toBeVisible(); expect(await page.evaluate(() => localStorage.getItem('offshore.v1'))).toBe(good);
  await put('{oops'); await page.reload(); await expect(page.locator('.lamp:visible')).toHaveCount(0); expect(bad).toEqual([]);
});
test.describe('首页，没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('随手翻到有一件，曲子有原生播放器', async ({ page }) => { await page.goto('/ashore/'); await expect(page.locator('[data-leaf]:visible')).toHaveCount(1); await expect(page.locator('audio:visible')).toHaveCount(1); await expect(page.locator('.cell')).toHaveCount(8); });
});

const tab = (page: Page, name: string) => page.getByRole('tab', { name });
test('唱片店：选中的抽到最前面，黑胶露出一半；原来的地方空着', async ({ page }) => {
  await page.goto('/ashore/record-shop/'); await expect(page.getByRole('tab')).toHaveCount(0);                              // nothing in the crates yet, so no tabs
  for (const i of [0, 1]) {
    await picks(page).nth(i).click(); await page.waitForTimeout(500); const [sleeve, disc] = [(await shown(page).locator('.cover').boundingBox())!, (await shown(page).locator('.disc').boundingBox())!];
    const out = (disc.x + disc.width - (sleeve.x + sleeve.width)) / disc.width; expect(out).toBeGreaterThan(0.4); expect(out).toBeLessThan(0.6);
    expect(await shown(page).locator('.cover').evaluate((e) => { const b = e.getBoundingClientRect(), top = document.elementFromPoint(b.right - 12, b.top + b.height / 2); return e.contains(top); })).toBe(true);
    await expect(nowPicked(page).locator('.cover')).toHaveCSS('opacity', '0'); await expect(page.locator('[data-pick]:not([aria-current]) .cover').first()).toHaveCSS('opacity', '1');
  }
});
test('唱片箱：翻标签看没上墙的，每张都抽得出来；从墙上往后按，箱子自己打开', async ({ page }) => {
  await page.goto(`${STRESS}/ashore/record-shop/`); await expect(page.locator('[data-pick]:visible')).toHaveCount(3); await tab(page, '唱片箱里').click(); await expect(page.locator('[data-pick]:visible')).toHaveCount(17); await expect(shown(page)).toHaveAttribute('data-work', 'koibito-e');
  for (const i of [0, 8, 16]) { const p = page.locator('[data-pick]:visible').nth(i); await p.click(); await expect(shown(page)).toHaveAttribute('data-work', (await p.getAttribute('data-pick'))!); await expect(shown(page).locator('.cover')).toBeVisible(); }
  await tab(page, '唱片箱里').focus(); await page.keyboard.press('ArrowLeft'); await expect(tab(page, '墙上的')).toBeFocused(); await expect(page.locator('[data-pick]:visible')).toHaveCount(3);
  await picks(page).nth(2).focus(); await page.keyboard.press('ArrowRight'); await expect(picks(page).nth(3)).toBeFocused(); await expect(tab(page, '唱片箱里')).toHaveAttribute('aria-selected', 'true');
  await page.goto(`${STRESS}/ashore/en/record-shop/#spare-9`); await expect(tab(page, 'In the crates')).toHaveAttribute('aria-selected', 'true');
});
for (const [width, height] of [[1280, 720], [390, 844]] as const) test(`唱片店：内页放得下整段对话，唱片堆不压住它，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  for (const [at, ids] of [['/ashore', site.works.filter((w) => w.room === 'record-shop').map((w) => w.id)], [`${STRESS}/ashore`, ['spare-1', 'spare-2', 'spare-3', 'spare-4']]] as const) for (const lang of ['', 'en/']) for (const id of ids) {
    await page.goto('about:blank'); await page.goto(`${at}/${lang}record-shop/#${id}`); await expect(shown(page)).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0);
    const sheet = shown(page).locator('.sheet'); expect(await sheet.evaluate((e) => e.scrollHeight - e.clientHeight), id).toBeLessThanOrEqual(1);
    const boxes = (await Promise.all([page.locator('.picker'), sheet, shown(page).locator('.sleeve'), page.locator('.ways')].map((l) => l.boundingBox()))).map((b) => b!);
    for (let i = 0; i < 4; i++) for (let k = i + 1; k < 4; k++) { const [a, b] = [boxes[i]!, boxes[k]!]; expect(a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1, `${lang}${id} ${i}-${k}`).toBe(true); }
  }
});
test.describe('减少动态效果', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('放曲子时休止不动', async ({ page }) => { await page.goto('/ashore/composition-room/'); const row = page.locator('[data-track]').first(); await row.getByRole('button').click(); await expect(row.getByRole('slider')).toBeVisible(); expect(await beat(page)).toBe('none'); });
  test('唱片店：黑胶直接在外面', async ({ page }) => { await page.goto('/ashore/record-shop/'); await picks(page).nth(1).click(); await expect(shown(page).locator('.disc')).toHaveCSS('animation-name', 'none'); });
});

const sub = (page: Page, which: 'first' | 'second') => shown(page).locator(`[data-now] .${which}`), nextLine = (page: Page) => shown(page).locator('[data-next]');
const film = site.works.filter((w) => w.room === 'screening-room'), said = film.map((w) => site.talks[`work:${w.id}`]!.start!.lines);
test('放映室：字幕一次一句，中英两行，页面的语言在上；点银幕、空格、回车都放下一句，放完从头放', async ({ page }) => {
  const [a] = said; await page.goto('/ashore/en/screening-room/'); await expect(sub(page, 'first')).toHaveText(a![0]!.en); await expect(sub(page, 'second')).toHaveText(a![0]!.zh);
  await page.goto('/ashore/screening-room/'); await expect(sub(page, 'first')).toHaveText(a![0]!.zh); await expect(sub(page, 'second')).toHaveText(a![0]!.en); await expect(sub(page, 'second')).toHaveAttribute('lang', 'en');
  const go = [() => shown(page).locator('h2').click(), async () => { await nextLine(page).focus(); await page.keyboard.press('Space'); }, () => page.keyboard.press('Enter')];
  for (let i = 1; i < a!.length; i++) { await go[(i - 1) % 3]!(); await expect(sub(page, 'first')).toHaveText(a![i]!.zh); }
  await expect(nextLine(page)).toHaveText('从头放'); await nextLine(page).click(); await expect(sub(page, 'first')).toHaveText(a![0]!.zh); await expect(nextLine(page)).toHaveText('下一句');
});
test('放映室：放到一半换一部，从第一句开始；票根跟着改', async ({ page }) => {
  await page.goto('/ashore/screening-room/'); const ticket = page.locator('.ticket'); await expect(ticket).toHaveCount(film.length + 1); await expect(ticket.nth(0)).toContainText('正在放'); await expect(ticket.nth(1)).toContainText('下一场'); await expect(ticket.last()).toContainText('还没定'); await expect(ticket.last().locator('a')).toHaveCount(0);
  await nextLine(page).click(); await picks(page).nth(1).click(); await expect(sub(page, 'first')).toHaveText(said[1]![0]!.zh); await expect(ticket.nth(1)).toContainText('正在放'); await expect(ticket.nth(0)).not.toContainText(/正在放|下一场/);
  await picks(page).nth(0).click(); await expect(sub(page, 'first')).toHaveText(said[0]![0]!.zh);
  await page.goto(`${STRESS}/ashore/screening-room/`); await expect(ticket).toHaveCount(film.length + 4); await expect(page.getByText('下一场')).toHaveCount(1);
});
test('放映室：字幕本是全部对话，写明谁说的', async ({ page }) => {
  await page.goto('/ashore/screening-room/'); const lines = shown(page).locator('.script li'); await expect(lines.first()).toBeHidden(); await shown(page).getByText('字幕本').click(); await expect(lines).toHaveCount(said[0]!.length); await expect(lines.first()).toBeVisible();
  const names = said[0]!.filter((l) => l.who !== 'narr').length; expect(names).toBeGreaterThan(0); await expect(shown(page).locator('.script li b')).toHaveCount(names);
});
for (const how of [{ javaScriptEnabled: false }, { contextOptions: { reducedMotion: 'reduce' as const } }]) test.describe(`放映室，${Object.keys(how)[0]}`, () => {
  test.use(how);
  test('字幕本直接摊开，没有“下一句”', async ({ page }) => { await page.goto('/ashore/screening-room/'); await expect(shown(page).first().locator('.script li').last()).toBeVisible(); await expect(page.locator('[data-next]:visible')).toHaveCount(0); });
});
test('放映室：最长的片名和每一句字幕在 390 宽都放得下', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const lang of ['', 'en/']) for (const [at, id, n] of [['/ashore', film[0]!.id, said[0]!.length], ['/ashore', film[1]!.id, said[1]!.length], [`${STRESS}/ashore`, 'film-1', 1]] as const) {
    await page.goto('about:blank'); await page.goto(`${at}/${lang}screening-room/#${id}`); await expect(shown(page)).toHaveAttribute('data-work', id);
    for (let i = 0; i < n; i++) { expect(await wide(page), id).toBeLessThanOrEqual(0); expect(await shown(page).locator('[data-screen]').evaluate((e) => e.scrollHeight - e.clientHeight), `${id} ${i}`).toBeLessThanOrEqual(1); if (i < n - 1) await nextLine(page).click(); }
  }
});

test('书店：点书脊，书摊开，右页是借书卡；左右键一本一本换', async ({ page }) => {
  const books = site.works.filter((w) => w.room === 'bookshop'); await page.goto('/ashore/bookshop/');
  const spine = page.locator('.spine'), up = (i: number) => spine.nth(i).evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).f + parseFloat(getComputedStyle(e).translate.split(' ')[1] ?? '0'));
  await picks(page).nth(1).click(); await expect(title(page)).toHaveText(books[1]!.title.zh); await expect.poll(() => up(1)).toBeLessThan(-8); await expect.poll(() => up(0)).toBe(0);
  const card = shown(page).getByRole('table', { name: '借书卡' }), lines = site.talks[`work:${books[1]!.id}`]!.start!.lines; await expect(card.getByRole('row')).toHaveCount(lines.length + 1); await expect(card.getByRole('rowheader')).toHaveCount(lines.filter((l) => l.who !== 'narr').length);
  const [l, r] = [(await shown(page).locator('.left').boundingBox())!, (await shown(page).locator('.right').boundingBox())!]; expect(r.x).toBeGreaterThanOrEqual(l.x + l.width - 1); expect(r.y).toBe(l.y);
  await page.keyboard.press('ArrowLeft'); await expect(title(page)).toHaveText(books[0]!.title.zh);
});
/** Twenty things in a room, the longest name and the oddest covers among them: all can be picked, and nothing sticks out. */
const crowded = (room: string, prefix: string) => { for (const width of [390, 1280]) test(`${room}：二十件都点得到，长名字、扁的高的封面都放得下，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const lang of ['', 'en/']) {
    await page.goto(`${STRESS}/ashore/${lang}${room}/`); await expect(picks(page)).toHaveCount(20); expect(await wide(page)).toBeLessThanOrEqual(0);
    for (const i of [19, 8, 0]) { const p = picks(page).nth(i), id = (await p.getAttribute('data-pick'))!; await p.click(); await expect(shown(page), id).toHaveAttribute('data-work', id); }
    for (const n of [1, 2, 3, 4]) {
      await page.goto('about:blank'); await page.goto(`${STRESS}/ashore/${lang}${room}/#${prefix}-${n}`); await expect(shown(page)).toHaveAttribute('data-work', `${prefix}-${n}`); expect(await wide(page), `${lang}${n}`).toBeLessThanOrEqual(0);
      const out = await shown(page).evaluate((w) => { const b = w.getBoundingClientRect(); return [...w.querySelectorAll('h2, p, li, td, th, img, .cover')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < b.left - 2 || r.right > b.right + 2); }).map((e) => e.outerHTML.slice(0, 80)); }); expect(out, `${lang}${n}`).toEqual([]);
      const cover = shown(page).locator('img.cover'), ratio = { 3: 2, 4: 1 / 3 }[n];
      if (ratio) await expect.poll(() => cover.evaluate((e: HTMLImageElement) => { const s = getComputedStyle(e); return e.naturalWidth && (s.objectFit === 'contain' || Math.abs(e.clientWidth / e.clientHeight - e.naturalWidth / e.naturalHeight) < 0.02); })).toBe(true);
    }
  }
}); };
crowded('bookshop', 'book');
test('工作室：夹子上换一张，蓝图跟着换；三段并排，链接在图名栏里', async ({ page }) => {
  const plans = site.works.filter((w) => w.room === 'workshop'); await page.goto('/ashore/workshop/');
  for (const [i, w] of plans.entries()) {
    await picks(page).nth(i).click(); await expect(title(page)).toHaveText(w.title.zh); await expect(shown(page).locator('.block').getByRole('link')).toHaveCount(w.links.length);
    const ys = await shown(page).locator('h3').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top))); expect(ys.length).toBeGreaterThan(0); expect(new Set(ys).size).toBe(1);
  }
});
crowded('workshop', 'project');

crowded('contemplation', 'paper');
test('沉思阁：点墙上的论文看摘要，“读全文”到那篇文章', async ({ page }) => {
  const hung = site.works.filter((w) => w.room === 'contemplation'); await page.goto('/ashore/contemplation/'); await picks(page).nth(1).click(); await expect(title(page)).toHaveText(hung[1]!.title.zh); await expect(shown(page).locator('.abstract')).toContainText(hung[1]!.abstract!.zh.slice(0, 20));
  await shown(page).getByRole('link', { name: '读全文' }).click(); await expect(page).toHaveURL(new RegExp(`/writing/${hung[1]!.id}/$`));
});
for (const js of [true, false]) test.describe(`沉思阁的抽屉，JavaScript ${js}`, () => {
  test.use({ javaScriptEnabled: js });
  test('鼠标和键盘都拉得开，短文点得进去；页面里没有提到钥匙', async ({ page }) => {
    await page.goto('/ashore/contemplation/'); const drawer = page.locator('.drawer'), notes = drawer.nth(1).getByRole('link'); await expect(drawer).toHaveCount(3); await expect(notes.first()).toBeHidden();
    for (const i of [0, 2]) { await drawer.nth(i).locator('summary').click(); await expect(drawer.nth(i).locator('p')).toBeVisible(); }
    await drawer.nth(1).locator('summary').focus(); await page.keyboard.press('Enter'); await expect(notes).toHaveCount(site.thoughts.length); await expect(notes.first()).toBeVisible(); await expect(page.locator('body')).not.toContainText(/钥匙|\bkey\b/);
    await notes.first().click(); await expect(page.locator('h1')).toHaveText(written.find((o) => o.kind === 'thought')!.title.zh);
  });
});

crowded('anime-room', 'anime');
test('动漫房：名字再长，带子也不出架子', async ({ page }) => {
  await page.goto(`${STRESS}/ashore/anime-room/`); const edge = await page.locator('.picker').evaluate((e) => e.getBoundingClientRect().right); for (const r of await page.locator('.tape').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().right))) expect(r).toBeLessThanOrEqual(edge);
});
test('动漫房：换一盘带子，电视上换片名和对话；带子伸出来一截', async ({ page }) => {
  const shows = site.works.filter((w) => w.room === 'anime-room'), x = (i: number) => picks(page).nth(i).locator('.tape').evaluate((e) => parseFloat(getComputedStyle(e).translate) || 0); await page.goto('/ashore/anime-room/'); const before = await x(1);
  await picks(page).nth(1).click(); await expect(title(page)).toHaveText(shows[1]!.title.zh); await expect(shown(page).locator('.line').first()).toHaveText(site.talks[`work:${shows[1]!.id}`]!.start!.lines[0]!.zh); await expect.poll(() => x(1)).toBeGreaterThan(before + 10);
  const [tv, doll] = [(await shown(page).locator('.tv').boundingBox())!, (await page.locator('.doll').boundingBox())!]; expect(doll.x + doll.width).toBeLessThanOrEqual(tv.x);
});
for (const js of [true, false]) test.describe(`小鸟，JavaScript ${js}`, () => {
  test.use({ javaScriptEnabled: js });
  test('鼠标和键盘都点得开', async ({ page }) => {
    const says = page.locator('.doll').getByText(site.items.find((o) => o.id === 'kotori')!.memory.zh); await page.goto('/ashore/anime-room/'); await expect(says).toBeHidden(); await page.locator('.doll summary').click(); await expect(says).toBeVisible(); expect(await wide(page)).toBeLessThanOrEqual(0);
    await page.keyboard.press('Enter'); await expect(says).toBeHidden(); await page.keyboard.press('Space'); await expect(says).toBeVisible();
  });
});

const games = [...site.works.filter((w) => w.room === 'arcade' && w.wall === 'novels'), ...site.works.filter((w) => w.room === 'arcade' && w.wall !== 'novels')], heard = (i: number) => site.talks[`work:${games[i]!.id}`]!.start!.lines;
const hash = (page: Page) => new URL(page.url()).hash, line = (page: Page) => shown(page).locator('[data-now] .first');
test('游戏厅：上下键只移光标，网址不变；回车打开，刷新还在；Esc 回来，焦点还在那一行', async ({ page }) => {
  await page.goto('/ashore/arcade/'); await expect(picks(page).first()).toBeVisible(); await expect(shown(page)).toHaveCount(0);
  await page.keyboard.press('ArrowDown'); await expect(picks(page).nth(1)).toBeFocused(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); await expect(picks(page).nth(1)).toBeFocused(); await expect(nowPicked(page)).toHaveAttribute('data-pick', games[1]!.id); expect(hash(page)).toBe(''); await expect(shown(page)).toHaveCount(0);
  await page.keyboard.press('Enter'); await expect(title(page)).toHaveText(games[1]!.title.zh); await expect(title(page)).toBeFocused(); await expect(picks(page).first()).toBeHidden(); expect(hash(page)).toBe(`#${games[1]!.id}`); await expect(line(page)).toHaveText(heard(1)[0]!.zh);
  await page.reload(); await expect(title(page)).toHaveText(games[1]!.title.zh);
  await page.keyboard.press('Escape'); await expect(shown(page)).toHaveCount(0); await expect(picks(page).nth(1)).toBeFocused(); expect(hash(page)).toBe(''); await page.keyboard.press('Escape'); await expect(picks(page).nth(1)).toBeFocused();
});
test('游戏厅：点一下就打开；“选别的”回去；换语言跟着开着的那个走', async ({ page }) => {
  await page.goto('/ashore/arcade/'); await picks(page).nth(3).click(); await expect(title(page)).toHaveText(games[3]!.title.zh); await expect(page.locator('[data-other]').first()).toHaveJSProperty('hash', `#${games[3]!.id}`);
  await page.getByRole('button', { name: '选别的' }).click(); await expect(picks(page).nth(3)).toBeFocused(); expect(hash(page)).toBe(''); await expect(page.locator('[data-other]').first()).toHaveJSProperty('hash', '');
});
test('游戏厅：后退回到选关，前进又打开；用 Esc 回来的，再后退就离开', async ({ page }) => {
  const at = (id: string) => expect.poll(() => hash(page)).toBe(id); await page.goto('/ashore/'); await page.goto('/ashore/arcade/');
  await picks(page).nth(2).click(); await expect(title(page)).toHaveText(games[2]!.title.zh); await page.goBack(); await expect(shown(page)).toHaveCount(0); await expect(picks(page).nth(2)).toBeFocused(); await at('');
  await page.goForward(); await expect(title(page)).toHaveText(games[2]!.title.zh); await at(`#${games[2]!.id}`);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await expect(shown(page)).toHaveCount(0); await at(''); await expect(picks(page).nth(2)).toBeFocused();
  await page.goBack(); await expect(page).toHaveURL(/\/ashore\/$/);
});
test('游戏厅：从链接直接进来的，Esc 到选关，后退回到来的地方；先跳到正文再打开，后退也回到选关', async ({ page }) => {
  await page.goto('/ashore/'); await page.goto('/ashore/arcade/#rewrite'); await page.keyboard.press('Escape'); await expect(picks(page).first()).toBeVisible(); expect(hash(page)).toBe(''); await page.goBack(); await expect(page).toHaveURL(/\/ashore\/$/);
  for (const h of ['#main', '#no-such']) { await page.goto('/ashore/'); await page.goto(`/ashore/arcade/${h}`); await expect(page.locator('[data-other]').first()).toHaveJSProperty('hash', ''); await picks(page).nth(1).click(); await expect(title(page)).toHaveText(games[1]!.title.zh); await page.goBack(); await expect(shown(page)).toHaveCount(0); await expect(picks(page).nth(1)).toBeVisible(); }
});
test('游戏厅：带编号的链接直接看到那个游戏；编号写错停在选关，没有报错', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message));
  await page.goto('/ashore/arcade/#rewrite'); await expect(shown(page)).toHaveAttribute('data-work', 'rewrite'); await expect(picks(page).first()).toBeHidden();
  for (const h of ['no-such', '%E0%A4%A']) { await page.goto('/ashore/'); await page.goto(`/ashore/arcade/#${h}`); await expect(picks(page).first()).toBeVisible(); await expect(shown(page)).toHaveCount(0); }
  expect(bad).toEqual([]);
});
test('游戏厅：对话一句一句出，点框、空格、回车都行；“全部”点开是全文；再打开从第一句开始', async ({ page }) => {
  await page.goto('/ashore/arcade/'); await page.keyboard.press('Enter'); const said_ = heard(0); await expect(line(page)).toHaveText(said_[0]!.zh); await expect(shown(page).locator('[data-now] .second')).toHaveCount(0);
  const go = [() => page.keyboard.press('Enter'), () => page.keyboard.press('Space'), () => shown(page).locator('[data-screen]').click({ position: { x: 60, y: 60 } })];
  for (let i = 1; i < said_.length; i++) { await go[(i - 1) % 3]!(); await expect(line(page)).toHaveText(said_[i]!.zh); }
  const all = shown(page).locator('.script li'); await expect(all.first()).toBeHidden(); await shown(page).getByText('全部', { exact: true }).click(); await expect(all).toHaveCount(said_.length); await expect(all.first()).toBeVisible();
  await page.keyboard.press('Escape'); await page.keyboard.press('Enter'); await expect(line(page)).toHaveText(said_[0]!.zh);
});
for (const how of [{ javaScriptEnabled: false }, { contextOptions: { reducedMotion: 'reduce' as const } }]) test.describe(`游戏厅，${Object.keys(how)[0]}`, () => {
  test.use(how);
  test('对话都摊开，没有按了没用的按钮', async ({ page }) => { await page.goto('/ashore/arcade/#rewrite'); await expect(page.locator('#rewrite .script li').last()).toBeVisible(); await expect(page.locator('[data-next]:visible')).toHaveCount(0); if ('javaScriptEnabled' in how) { await expect(page.locator('[data-back]:visible')).toHaveCount(0); await expect(picks(page).first()).toBeVisible(); await expect(shown(page)).toHaveCount(games.length); } });
});
for (const width of [390, 1280]) test(`游戏厅：二十个、长名字、扁的高的封面、最长的一句都放得下，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const lang of ['', 'en/']) {
    await page.goto(`${STRESS}/ashore/${lang}arcade/`); await expect(picks(page)).toHaveCount(20); expect(await wide(page)).toBeLessThanOrEqual(0);
    for (const i of [19, 8, 0]) { const p = picks(page).nth(i), id = (await p.getAttribute('data-pick'))!; await p.click(); await expect(shown(page), id).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0); await page.keyboard.press('Escape'); }
    for (const id of ['novel-1', 'novel-2', 'novel-3', 'play-4', ...games.map((w) => w.id)]) {
      await page.goto('about:blank'); await page.goto(`${STRESS}/ashore/${lang}arcade/#${id}`); await expect(shown(page)).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0); const n = await shown(page).locator('.script li').count(), tall = async () => (await shown(page).locator('[data-screen]').boundingBox())!.height, h = await tall();
      for (let i = 1; i < n; i++) { await nextLine(page).click(); expect(await tall(), `${lang}${id} ${i}`).toBe(h); }      // the frame keeps still
    }
  }
});

test('按“跳到正文”不会换掉正在看的那一件', async ({ page }) => {
  await page.goto('/ashore/record-shop/#the-unattended'); await page.locator('.skip').focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/#main$/); await expect(shown(page)).toHaveAttribute('data-work', 'the-unattended');
});
const written = articles(site), papers = written.filter((o) => o.kind === 'paper').length, rows = (page: Page) => page.locator('[data-kind-of]:visible'), kinds = (page: Page) => page.locator('[data-kinds] a');
test('列表：每一行都打得开；只看一类，刷新后还是那一类', async ({ page }) => {
  await page.goto('/ashore/writing/'); await expect(rows(page)).toHaveCount(written.length); expect(await rows(page).locator('a').evaluateAll((l) => l.map((a) => (a as HTMLAnchorElement).pathname))).toEqual(written.map((o) => `/ashore/writing/${o.id}/`));
  for (const o of written) expect((await page.request.get(`/ashore/writing/${o.id}/`)).status(), o.id).toBe(200);
  await expect(kinds(page)).toHaveText(['全部', '漂流瓶', '短文', '论文']); await expect(kinds(page).first()).toHaveAttribute('aria-current', 'true');
  await kinds(page).filter({ hasText: '论文' }).click(); await expect(rows(page)).toHaveCount(papers); await expect(page).toHaveURL(/#paper$/); await expect(page.locator('[data-kinds] [aria-current]')).toHaveText('论文');
  await page.reload(); await expect(rows(page)).toHaveCount(papers); await page.getByRole('link', { name: 'English' }).click(); await expect(page).toHaveURL(/\/en\/writing\/#paper$/); await expect(rows(page)).toHaveCount(papers);
  await kinds(page).filter({ hasText: 'All' }).click(); await expect(rows(page)).toHaveCount(written.length); expect(new URL(page.url()).hash).toBe('');
});
test('文章页：上一篇、下一篇和列表的次序一致，两头没有', async ({ page }) => {
  await page.goto(`/ashore/writing/${written[0]!.id}/`); await expect(page.locator('[rel=prev]')).toHaveCount(0);
  for (const o of written) { await expect(page).toHaveURL(new RegExp(`/writing/${o.id}/$`)); await expect(page.locator('h1')).toHaveText(o.title.zh); if (o !== written.at(-1)) await page.locator('[rel=next]').click(); }
  await expect(page.locator('[rel=next]')).toHaveCount(0); await page.locator('[rel=prev]').click(); await expect(page).toHaveURL(new RegExp(`/writing/${written.at(-2)!.id}/$`));
});
test('只有英文的论文，中文网址也有，注明只有英文，正文标着 lang="en"', async ({ page }) => {
  await page.goto('/ashore/writing/self-control/'); await expect(page.getByText('这一篇只有英文。')).toBeVisible(); await expect(page.locator('.text')).toHaveAttribute('lang', 'en'); await expect(page.locator('.text h2').first()).toBeVisible(); await expect(page.locator('.text em').first()).toBeVisible();
  await page.goto('/ashore/en/writing/self-control/'); await expect(page.getByText('This one is only in English.')).toHaveCount(0);
});
test('一行不超过 38 个汉字或 75 个英文字母', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const longest = () => page.locator('.text p').evaluateAll((ps) => Math.max(...ps.map((p) => {
    const lines = new Map<number, number>(), walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let i = 0; i < n.textContent!.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const y = Math.round(r.getBoundingClientRect().bottom / 8); lines.set(y, (lines.get(y) ?? 0) + 1); }
    return Math.max(...lines.values());
  })));
  await page.goto('/ashore/writing/loop/'); expect(await longest()).toBeLessThanOrEqual(38);
  for (const url of ['/ashore/writing/self-control/', '/ashore/en/writing/failure-of-the-form/']) { await page.goto(url); const n = await longest(); expect(n).toBeLessThanOrEqual(75); expect(n).toBeGreaterThan(55); }
  await page.goto('/ashore/about/'); expect(await longest()).toBeLessThanOrEqual(38);
});
test('有关的房间：循环播放 → 唱片店；最近 → 没有这一行', async ({ page }) => {
  await page.goto('/ashore/writing/loop/'); await page.locator('[data-belongs] a').click(); await expect(page).toHaveURL(/\/ashore\/record-shop\/$/);
  await page.goto('/ashore/writing/lately/'); await expect(page.locator('[data-belongs]')).toHaveCount(0);
});
test('三篇试写的文章：两种语言、一种语言、图片都显示', async ({ page }) => {
  await page.goto(`${STRESS}/ashore/writing/`); await expect(kinds(page)).toHaveText(['全部', '漂流瓶', '短文', '论文', '文章']); await kinds(page).last().click(); await expect(rows(page)).toHaveCount(3);
  const loaded = async (at: string) => { await page.locator(at).scrollIntoViewIfNeeded(); await expect.poll(() => page.locator(at).evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0); };
  await page.goto(`${STRESS}/ashore/writing/both/`); await expect(page.locator('h1')).toHaveText('两种语言'); await expect(page.locator('.text h2')).toHaveText('小标题'); await expect(page.getByText('<b>不是粗体</b>')).toBeVisible(); await loaded('.text img');
  await page.goto(`${STRESS}/ashore/en/writing/both/`); await expect(page.locator('.text')).toHaveText(/The first paragraph/);
  await page.goto(`${STRESS}/ashore/en/writing/only-zh/`); await expect(page.getByText('This one is only in Chinese.')).toBeVisible(); await expect(page.locator('.text')).toHaveAttribute('lang', 'zh-CN'); await loaded('.letter > img');
  await page.goto(`${STRESS}/ashore/writing/only-en/`); await expect(page.getByText('这一篇只有英文。')).toBeVisible();
});
test('技能点开看介绍，键盘也行', async ({ page }) => {
  await page.goto('/ashore/about/'); const skill = page.locator('[data-skill]').first(), says = skill.getByText(site.skills[0]!.intro.zh); await expect(says).toBeHidden(); await skill.locator('summary').click(); await expect(says).toBeVisible();
  await skill.locator('summary').focus(); await page.keyboard.press('Enter'); await expect(says).toBeHidden(); await page.keyboard.press('Space'); await expect(says).toBeVisible();
  await page.locator('[data-site] a').click(); await expect(page).toHaveURL(/5191\/\?lang=zh$/);
});
test.describe('文章和关于我，没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('列表一篇不少，没有按了没用的按钮；技能也点得开', async ({ page }) => {
    await page.goto('/ashore/writing/'); await expect(rows(page)).toHaveCount(written.length); await expect(kinds(page).first()).toBeHidden();
    await page.goto('/ashore/about/'); await page.locator('[data-skill] summary').first().click(); await expect(page.getByText(site.skills[0]!.intro.zh)).toBeVisible();
  });
});
for (const lang of ['', 'en/']) test(`390、768、1280、1920 都不横向溢出（${lang || '中文'}）`, async ({ page }) => {
  test.setTimeout(40_000);
  for (const p of ['', ...ROOMS.map((r) => `${r}/`), 'writing/', 'writing/self-control/', 'writing/loop/', 'about/']) { await page.goto(`/ashore/${lang}${p}`); for (const width of [390, 768, 1280, 1920]) { await page.setViewportSize({ width, height: 900 }); expect(await wide(page), `${p} ${width}`).toBeLessThanOrEqual(0); } }
});
for (const [room, n] of Object.entries(COUNTS)) if (n) test(`脚本没下载下来：${room} 的作品照样一件不少`, async ({ page }) => {
  await page.route('**/*.js', (r) => r.abort()); await page.goto(`/ashore/${room}/`); await expect(page.locator('html')).not.toHaveClass(/js/); await expect(shown(page)).toHaveCount(n);
});
test('放映室：连着快点也一句一句往下；别处选中了字，按钮照样管用', async ({ page }) => {
  await page.goto('/ashore/screening-room/'); await sub(page, 'first').click({ clickCount: 3 }); await expect(sub(page, 'first')).toHaveText(said[0]![3]!.zh);
  await page.evaluate(() => getSelection()!.selectAllChildren(document.querySelector('h1')!)); await nextLine(page).focus(); await page.keyboard.press('Enter'); await expect(sub(page, 'first')).toHaveText(said[0]![4 % said[0]!.length]!.zh);
});
for (const [room, id] of [['anime-room', 'anime-17'], ['bookshop', 'book-16'], ['record-shop', 'spare-17']] as const) test(`带编号的链接：左边那一列也滚到选中的那件，页面不动（${room}）`, async ({ page }) => {
  await page.goto(`${STRESS}/ashore/${room}/#${id}`); const seen = () => page.evaluate(() => { const box = document.querySelector('[data-picker]')!.getBoundingClientRect(), a = document.querySelector('[data-picker] [aria-current]')!.getBoundingClientRect(); return a.top >= box.top - 1 && a.bottom <= box.bottom + 1; });
  await expect(page.locator('[data-picker] [aria-current]')).toHaveAttribute('data-pick', id); await expect.poll(seen).toBe(true); expect(await page.evaluate(() => scrollY)).toBe(0);
});
