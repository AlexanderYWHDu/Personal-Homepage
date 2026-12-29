import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

const site = validate(readContentDir('content')).content!;

test.describe('没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('打得开，换语言停在同一页，去岛上是游戏的标题页', async ({ page }) => {
    await page.goto('/ashore/'); await expect(page.locator('h1')).toHaveText('靠岸'); await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.getByRole('link', { name: '去岛上' })).toHaveJSProperty('href', 'http://localhost:5191/?lang=zh');
    await page.getByRole('link', { name: 'English' }).click(); await expect(page).toHaveURL(/\/ashore\/en\/$/); await expect(page.locator('h1')).toHaveText('Ashore');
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
  await page.goto(`${STRESS}/ashore/anime-room/`); await expect(page.locator('main')).toContainText('还空着'); expect(await wide(page)).toBeLessThanOrEqual(0);
});
