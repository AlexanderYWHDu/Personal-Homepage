import { expect, test, type Page } from '@playwright/test';
import { btn, choose, preload, readToEnd } from './steps.ts';

const ROOMS = ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room'], KEYS = [...ROOMS.map((r) => `${r}-key`), 'fore-key'];
const aboard = async (page: Page, lang = 'zh') => { await preload(page, KEYS, ['fore:arrive'], ['corridor', 'aft', 'fore']); await page.goto(`/?place=fore&lang=${lang}`); await page.getByTestId('turn-right').click(); };
const log = (page: Page) => page.getByTestId('near').getByRole('button', { name: '航海日志' });
/** Reads the log from wherever it opens to the choice about the last page. */
const toTheLast = async (page: Page) => { await log(page).click(); for (let i = 0; i < 9; i++) { await readToEnd(page); if (await btn(page, /翻到最后一页。/).isVisible()) return; await page.getByTestId('choices').getByRole('button').first().click(); } throw new Error('no last page'); };
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('offshore.v1')!) as { ended?: boolean; bottles: string[] });
const fade = (page: Page) => page.getByTestId('voyage').getByText('Alexander Du').evaluate((e) => e.getAnimations().length);

test('从旧存档读完日志：名字浮现，关掉面板来了最后一只瓶子', async ({ page }) => {
  await aboard(page); await toTheLast(page); expect((await saved(page)).ended).toBeFalsy(); await choose(page, '翻到最后一页。');
  const sheet = page.getByTestId('voyage'); await expect(sheet).toBeVisible(); expect(await fade(page)).toBe(1); await expect(sheet).toContainText('空着'); await expect(page.getByTestId('toast')).toBeEmpty();
  await expect(sheet.getByText('Alexander Du')).toHaveCSS('opacity', '1', { timeout: 6000 });
  await btn(page, '关上').click(); await expect(page.getByTestId('choices')).toContainText('合上日志。');
  const toast = page.getByTestId('toast'); await expect(toast).toContainText('自我介绍（接着写）');
  await toast.getByRole('button').first().click(); await expect(page.getByTestId('bottles')).toContainText('又回来接着写的人');
});
test('最后一页开着就刷新：算到过结局，瓶子在，只有一只；没翻到就刷新：不算，日志能重读', async ({ page }) => {
  await aboard(page); await log(page).click(); await readToEnd(page); await page.getByTestId('choices').getByRole('button').first().click(); await page.reload(); expect((await saved(page)).ended).toBeFalsy();
  await page.getByTestId('turn-right').click(); await toTheLast(page); await choose(page, '翻到最后一页。'); await expect(page.getByTestId('voyage')).toBeVisible(); await page.reload();
  const s = await saved(page); expect(s.ended).toBe(true); expect(s.bottles.filter((b) => b === 'rest')).toHaveLength(1);
  await page.getByTestId('turn-right').click(); await log(page).click(); await readToEnd(page); await choose(page, '翻到最后一页。'); await expect(page.getByTestId('voyage')).toBeVisible(); expect(await fade(page)).toBe(0);
});
test('减少动态效果时名字直接在那里；第二次打开也是', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await aboard(page); await toTheLast(page);
  for (let i = 0; i < 2; i++) { await choose(page, '翻到最后一页。'); await expect(page.getByTestId('voyage').getByText('Alexander Du')).toHaveCSS('opacity', '1', { timeout: 300 }); expect(await fade(page)).toBe(0); await btn(page, '关上').click(); await page.waitForTimeout(450); }
});
test.describe('手机竖屏', () => {
  test.use({ viewport: { width: 375, height: 667 }, baseURL: 'http://localhost:5193' });
  for (const lang of ['zh', 'en']) for (const kind of ['from', 'date', 'none']) test(`${kind} ${lang}：不溢出，关闭按钮点得到`, async ({ page }) => {
    await page.goto(`/shelf.html?voyage=${kind}&lang=${lang}`); const sheet = page.getByTestId('voyage'); await expect(sheet).toBeVisible();
    expect(await sheet.evaluate((e) => [e, ...e.querySelectorAll('dd, dt')].every((o) => o.scrollWidth <= o.clientWidth + 1))).toBe(true);
    await expect(sheet.locator('.washed')).toHaveCount(kind === 'none' ? 2 : 1); await sheet.locator('header button').click(); await expect(sheet).toHaveCount(0);
  });
});
const ended = (page: Page) => page.addInitScript((keys) => { if (!localStorage.getItem('offshore.v1')) localStorage.setItem('offshore.v1', JSON.stringify({ v: 1, started: true, seen: [], keys, visited: ['corridor', 'aft', 'fore'], ended: true, lang: 'zh', sound: false, paint: true })); }, KEYS);
test('到过结局：地图有尾流和坐标，关掉再开坐标不同；重新开始后都没有了', async ({ page }) => {
  await ended(page); await page.goto('/?place=shore&lang=zh'); await btn(page, '地图').click(); const fix = page.locator('.fix');
  await expect(fix).toHaveText(/^南纬 \d+°\d\d\.\d{3}′\s西经 1\d\d°\d\d\.\d{3}′$/); await expect(page.locator('.wake')).toHaveCount(3); const was = await fix.textContent();
  await page.waitForTimeout(1500); expect(await fix.textContent()).toBe(was);
  await btn(page, 'B1').click(); await expect(fix).toHaveText(was!); await expect(page.locator('.wake')).toHaveCount(0); await btn(page, '地上').click();
  await btn(page, '岸边').click(); await btn(page, '地图').click(); await expect(fix).not.toHaveText(was!);
  await page.goto('/?lang=zh'); await btn(page, '重新开始').click(); await page.getByTestId('restart').locator('.answers button').last().click(); await btn(page, '醒来').click(); await btn(page, '跳过').click(); await btn(page, '地图').click();
  await expect(page.getByTestId('map')).toBeVisible(); await expect(fix).toHaveCount(0); await expect(page.locator('.wake')).toHaveCount(0);
});
for (const [width, height] of [[1280, 720], [768, 1024], [375, 667], [812, 375]] as const) test(`${width}×${height}：坐标不压住地图上的名字，也不出屏`, async ({ page }) => {
  await page.setViewportSize({ width, height }); await ended(page);
  for (const lang of ['zh', 'en']) {
    await page.goto(`/?place=shore&lang=${lang}`); if (await page.locator('.fold').isVisible()) await page.locator('.fold').click(); await btn(page, lang === 'zh' ? '地图' : 'Map').click();
    for (const floor of [1, 0]) {
      await page.locator('.floors button').nth(floor).click();
      const hit = await page.evaluate(() => { const box = (e: Element) => e.getBoundingClientRect(), f = box(document.querySelector('.fix')!); return { off: f.left < 0 || f.right > innerWidth || f.bottom > innerHeight, over: [...document.querySelectorAll('.node, header button')].filter((e) => { const b = box(e); return b.width && b.left < f.right && b.right > f.left && b.top < f.bottom && b.bottom > f.top; }).map((e) => e.textContent) }; });
      expect(hit, `${lang} ${floor}`).toEqual({ off: false, over: [] });
    }
  }
});
