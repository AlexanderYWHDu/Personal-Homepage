import { expect, test } from '@playwright/test';
import { btn, choose, preload, readToEnd } from './steps.ts';

const ROOMS = ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room'], KEYS = ROOMS.map((r) => `${r}-key`);

test('拿着第九把钥匙，从走廊北面走进去，地图上叫船长室', async ({ page }) => {
  await preload(page, [...KEYS, 'fore-key'], ['corridor:arrive', 'aft:keeper'], ['corridor', 'aft']); await page.goto('/?place=corridor&lang=zh');
  await page.getByTestId('near').getByRole('button', { name: '船长室', exact: true }).click(); await readToEnd(page); await choose(page, '进去。');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('船长室'); await expect(page.getByTestId('lines')).toContainText('没有人');
  await btn(page, '地图').click(); await expect(btn(page, 'B1')).toHaveAttribute('aria-pressed', 'true'); await expect(btn(page, '船长室')).toHaveClass(/lit/); await btn(page, '船长室').click(); await expect(page.getByRole('heading', { level: 1 })).toContainText('船长室');
});
test('没拿到就打开 ?place=fore，停在标题页，页面上没有“船长室”', async ({ page }) => {
  await preload(page, KEYS, [], ['corridor', 'aft']); await page.goto('/?place=fore&lang=zh'); await expect(btn(page, '继续')).toBeVisible(); await expect(page.locator('body')).not.toContainText('船长室');
});
