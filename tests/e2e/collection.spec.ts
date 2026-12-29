import { expect, test, type Page } from '@playwright/test';
import { btn, readToEnd, settle } from './steps.ts';

const near = (page: Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });

test('空展柜照实说；关上后听到箱子的话，第二次点不重说', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh');
  await page.keyboard.press('ArrowLeft');
  await near(page, '唱片箱').click();
  const sheet = page.getByTestId('collection');
  await expect(sheet.getByRole('heading', { name: '唱片箱' })).toBeVisible();
  await expect(sheet).toContainText('还空着。');
  await expect(sheet.getByRole('button')).toHaveCount(1);                              // only the way out
  await btn(page, '关上').click();
  await expect(page.getByTestId('lines')).toContainText('软木');
  await readToEnd(page); await page.getByTestId('choices').getByRole('button').last().click();
  const said = await page.locator('.line').count();
  await near(page, '唱片箱').click(); await btn(page, '关上').click(); await settle(page);
  expect(await page.locator('.line').count()).toBe(said);
});

test.describe('装满的展柜', () => {
  test.use({ baseURL: 'http://localhost:5193' });
  const open = async (page: Page, n = 40) => {
    await page.route('**/{covers,shelves}/*.svg', (r) => {
      const [, w, h] = /(\d+)x(\d+)/.exec(r.request().url())!;
      return r.fulfill({ contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#a55"/></svg>` });
    });
    await page.goto(`/shelf.html?n=${n}`);
    await page.getByTestId('card').first().waitFor();
  };
  const at = (page: Page) => page.getByTestId('reel').evaluate((e) => e.scrollLeft);
  const rest = async (page: Page) => { let was = -1; await expect.poll(async () => { const now = await at(page), still = now === was; was = now; return still; }, { intervals: [120] }).toBe(true); return at(page); };

  test('横竖不一的图片都不变形，没图的是纸卡', async ({ page }) => {
    await open(page);
    await expect(page.getByTestId('card')).toHaveCount(40);
    await expect.poll(() => page.locator('.reel img').evaluateAll((all) => (all as HTMLImageElement[]).slice(0, 4).every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
    const off = await page.locator('.reel img').evaluateAll((all) => (all as HTMLImageElement[]).slice(0, 4).map((i) => { const b = i.getBoundingClientRect(); return Math.abs(b.width / b.height / (i.naturalWidth / i.naturalHeight) - 1); }));
    for (const o of off) expect(o).toBeLessThan(0.01);
    await expect(page.getByTestId('card').nth(3).locator('img')).toHaveCount(0); await expect(page.getByTestId('card').nth(3)).toContainText('第 4 件');
  });

  test('左右键翻展柜，后面的房间不跟着转；到头时按钮停用', async ({ page }) => {
    await open(page);
    const back = btn(page, '前一张'), on = btn(page, '后一张');
    await expect(back).toBeDisabled();
    await expect.poll(() => page.locator('.reel img').evaluateAll((all) => (all as HTMLImageElement[]).slice(0, 4).every((i) => i.complete && i.naturalWidth > 0))).toBe(true);   // until then the cards aren’t as wide as they will be
    /** How far the reel is from having card `i` at its left edge. */
    const off = (i: number) => page.getByTestId('reel').evaluate((e, n) => { const all = [...e.children] as HTMLElement[]; return Math.abs(all[n]!.offsetLeft - all[0]!.offsetLeft - e.scrollLeft); }, i);
    for (const [key, card] of [['ArrowRight', 1], ['ArrowRight', 2], ['ArrowLeft', 1]] as const) { await page.keyboard.press(key); await expect.poll(() => off(card)).toBeLessThan(3); }
    expect(await page.evaluate('shelf.turned')).toBe(0);
    await page.getByTestId('reel').evaluate((e) => e.scrollTo({ left: e.scrollWidth, behavior: 'instant' }));
    await expect(on).toBeDisabled(); await expect(back).toBeEnabled();
  });

  test('鼠标能拖能滚，拖完不算点击；点一下没上墙的作品会开口', async ({ page }) => {
    await open(page);
    const first = page.getByTestId('card').first().getByRole('button'), b = (await first.boundingBox())!;
    await page.mouse.move(b.x + 200, b.y + 100); await page.mouse.down(); await page.mouse.move(b.x + 100, b.y + 100, { steps: 4 }); await page.mouse.move(b.x + 20, b.y + 100, { steps: 4 }); await page.mouse.up();
    expect(await rest(page)).toBeGreaterThan(50); expect(await page.evaluate('shelf.talk')).toBeNull();
    const before = await at(page); await page.mouse.wheel(0, 600); await expect.poll(() => at(page)).toBeGreaterThan(before + 100);
    await page.getByTestId('reel').evaluate((e) => e.scrollTo({ left: 0, behavior: 'instant' }));
    await first.click(); expect(await page.evaluate('shelf.talk')).toBe('work:b');
  });

  test('只有一件时不显示箭头；手机上页面不横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await open(page, 1); await expect(btn(page, '后一张')).toHaveCount(0);
    await open(page, 40);
    expect(await page.getByTestId('collection').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });
});
