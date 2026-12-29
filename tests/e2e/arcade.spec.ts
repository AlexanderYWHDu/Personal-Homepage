import { expect, test, type Page } from '@playwright/test';
import { btn, choose, openMap, readToEnd } from './steps.ts';

const near = (page: Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
const lines = (page: Page) => page.getByTestId('lines');

test('从唱片店掀开暗格下去，投币先开口；再点梯子上来', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh');
  await near(page, '地板上的暗格').click(); await readToEnd(page);
  await choose(page, '先不下去。');
  await near(page, '地板上的暗格').click();
  await expect(near(page, '投币')).toBeVisible();                                       // once you know what it is, it simply opens
  await expect(lines(page)).toContainText('再来一局'); await readToEnd(page); await choose(page, '先看看别的。');
  await page.getByTestId('turn-right').click(); await page.getByTestId('turn-right').click();
  await near(page, '梯子').click(); await readToEnd(page); await choose(page, '爬上去。');
  await expect(near(page, '爵士')).toBeVisible();
});

test('两面墙各有自己的展柜', async ({ page }) => {
  await page.goto('/?place=arcade&lang=zh');
  const sheet = page.getByTestId('collection');
  await page.getByTestId('turn-left').click(); await near(page, '盒子柜').click();
  await expect(sheet.getByRole('heading', { name: '盒子柜' })).toBeVisible(); await btn(page, '关上').click(); await readToEnd(page); await choose(page, '先看看别的。');
  await page.getByTestId('turn-right').click(); await page.getByTestId('turn-right').click(); await near(page, '卡带柜').click();
  await expect(sheet.getByRole('heading', { name: '卡带柜' })).toBeVisible();
});

test('按退币，拿到钥匙', async ({ page }) => {
  await page.goto('/?place=arcade&lang=zh');
  await page.getByTestId('turn-left').click(); await near(page, '《SeaBed》').click(); await readToEnd(page); await choose(page, '放回墙上。');
  await page.getByTestId('turn-right').click(); await near(page, '投币').click(); await readToEnd(page);
  await choose(page, '你总在晃，是不是有东西卡着？'); await readToEnd(page);
  await choose(page, '按一下退币。'); await readToEnd(page);
  await choose(page, '收好钥匙。');
  await expect(page.getByTestId('key')).toContainText('游戏厅的钥匙'); await btn(page, '收好').click();
  await expect(page.getByTestId('log')).toContainText('游戏厅的灯亮了');
  await openMap(page); await expect(btn(page, /游戏厅.*已点亮/)).toBeVisible();
});
