import { expect, test, type Page } from '@playwright/test';
import { btn, choose, openMap, readToEnd } from './steps.ts';

const near = (page: Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
const look = async (page: Page, name: string) => { await near(page, name).click(); await readToEnd(page); };
const openCan = async (page: Page) => {
  await choose(page, '能打开看看吗？');
  await readToEnd(page);
  await choose(page, '收好钥匙。');
  await expect(page.getByTestId('key')).toContainText('放映室的钥匙');
  await expect(page.getByTestId('key').locator('canvas[data-ready]')).toHaveCount(1);
  await btn(page, '收好').click();
  await expect(page.getByTestId('log')).toContainText('放映室的灯亮了');
};

test('看过没标签的胶片盒，回来问二十四，拿到钥匙', async ({ page }) => {
  await page.goto('/?place=screening-room&lang=zh');
  await look(page, '二十四');
  await expect(page.getByTestId('choices')).not.toContainText('没贴标签的那盒是什么？');
  await page.getByTestId('turn-right').click();
  await look(page, '没有标签的胶片盒');
  await page.getByTestId('turn-left').click();
  await look(page, '二十四');
  await choose(page, '没贴标签的那盒是什么？');
  await readToEnd(page);
  await openCan(page);
  await openMap(page);
  await expect(btn(page, /放映室.*已点亮/)).toBeVisible();
});

test('没碰过胶片盒，看过三样东西也能问出钥匙', async ({ page }) => {
  await page.goto('/?place=screening-room&lang=zh');
  await look(page, '银幕');
  await look(page, '座椅');
  await page.getByTestId('turn-right').click();
  await look(page, '胶片柜');
  await page.getByTestId('turn-left').click();
  await look(page, '二十四');
  await choose(page, '你有没有见过一把钥匙？');
  await readToEnd(page);
  await openCan(page);
});

test('载入途中换房间，停在后进的那间', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/bookshop-.*\.js/, async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
  await page.goto('/?place=record-shop&lang=zh');
  await openMap(page);
  await btn(page, /书店/).click();
  await btn(page, '地图').click();
  await btn(page, /放映室/).click();
  await near(page, '二十四').waitFor();
  await page.waitForTimeout(1800);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('放映室');
  await expect(near(page, '二十四')).toBeVisible();
  expect(errors).toEqual([]);
});
