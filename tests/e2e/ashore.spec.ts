import { expect, test } from '@playwright/test';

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
