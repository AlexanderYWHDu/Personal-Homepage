import { expect, test } from '@playwright/test';
import { btn, choose, preload, readToEnd } from './steps.ts';

const ROOMS = ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room'], KEYS = ROOMS.map((r) => `${r}-key`);
const near = (page: import('@playwright/test').Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });

test('八把钥匙的旧存档：继续，看到提示，点开是 B1，门亮着，点进动力室', async ({ page }) => {
  await preload(page, KEYS, ['corridor:arrive', 'corridor:aft'], ['shore', 'corridor']); await page.goto('/?lang=zh'); await btn(page, '继续').click();
  await expect(page.getByTestId('toast')).toContainText('现在能开了'); await btn(page, /地上/).click(); await expect(btn(page, '地上')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('toast').getByRole('button').first().click(); await expect(btn(page, 'B1')).toHaveAttribute('aria-pressed', 'true');
  const door = btn(page, /锁着的门，南面.*现在能开了/); await expect(door).toHaveClass(/lit/); await expect(btn(page, '锁着的门，北面')).toBeDisabled(); await expect(page.locator('body')).not.toContainText('动力室');
  await door.click(); await expect(page.getByRole('heading', { level: 1 })).toContainText('动力室'); await expect(page.getByTestId('log')).toContainText('压力表');
  await btn(page, '地图').click(); await expect(btn(page, '动力室')).toHaveClass(/lit/); await expect(page.getByTestId('toast')).not.toContainText('现在能开了');
});
test('八间房都从暗格下去、没进过走廊：提示点开，那扇门照样点得进去', async ({ page }) => {
  await preload(page, KEYS, [], ['shore', ...ROOMS]); await page.goto('/?lang=zh'); await btn(page, '继续').click(); await page.getByTestId('toast').getByRole('button').first().click();
  await expect(btn(page, '走廊')).toBeDisabled(); await btn(page, /锁着的门，南面.*现在能开了/).click(); await expect(page.getByRole('heading', { level: 1 })).toContainText('动力室');
});
test('没集齐就打开 ?place=aft，停在标题页，页面上没有“动力室”', async ({ page }) => {
  await preload(page, KEYS.slice(1), [], ['corridor']); await page.goto('/?place=aft&lang=zh'); await expect(btn(page, '继续')).toBeVisible(); await expect(page.locator('body')).not.toContainText('动力室');
});
test('打开最后一瓶，拿到第九把钥匙，道具栏多出第九格', async ({ page }) => {
  await preload(page, KEYS, ['aft:keeper'], ['corridor', 'aft']); await page.goto('/?place=aft&lang=zh');
  const slots = page.getByTestId('items').getByTestId('key-slot');
  await btn(page, '道具栏').click(); await expect(slots).toHaveCount(8); await page.keyboard.press('Escape');
  await page.getByTestId('turn-right').click(); await page.getByTestId('turn-right').click(); await near(page, '最后一瓶').click();
  for (const pick of ['“能打开吗？”', '收好钥匙。']) { await readToEnd(page); await choose(page, pick); }
  await expect(page.getByTestId('key')).toContainText('船长室的钥匙'); await btn(page, '打开道具栏').click(); await expect(slots).toHaveCount(9); await expect(page.getByTestId('items').locator('.hint')).toHaveCount(0);
  await page.keyboard.press('Escape'); await expect(page.getByTestId('log')).toContainText('不合算');
});
