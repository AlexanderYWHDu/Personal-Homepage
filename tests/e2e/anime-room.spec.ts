import { expect, test, type Page } from '@playwright/test';
import { btn, choose, openMap, readToEnd } from './steps.ts';

const near = (page: Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
const look = async (page: Page, name: string) => { await near(page, name).click(); await readToEnd(page); };

test('从放映室下来；把娃娃扶正，拿到钥匙，道具栏里也有她', async ({ page }) => {
  await page.goto('/?place=screening-room&lang=zh');
  await look(page, '地板上的暗格'); await choose(page, '掀开，下去。');
  await expect(page.getByTestId('lines')).toContainText('灯箱'); await readToEnd(page); await choose(page, '先看看别的。');
  await look(page, '神户小鸟布娃娃');
  await choose(page, '把她扶正。'); await readToEnd(page);
  await choose(page, '收好钥匙。');
  await expect(page.getByTestId('key')).toContainText('动漫房的钥匙'); await btn(page, '收好').click();
  await expect(page.getByTestId('log')).toContainText('动漫房的灯亮了'); await readToEnd(page); await choose(page, '继续。');
  await look(page, '神户小鸟布娃娃'); await expect(page.getByTestId('lines')).toContainText('端端正正');
  await openMap(page); await expect(btn(page, /动漫房.*已点亮/)).toBeVisible();
  await btn(page, '道具栏').click();
  await expect(page.getByTestId('items').getByTestId('thing')).toContainText('神户小鸟布娃娃');
  await expect(page.getByTestId('items').getByTestId('thing').locator('canvas[data-ready]')).toHaveCount(1);
});

test('没碰过娃娃，赛璐璐会说出她来', async ({ page }) => {
  await page.goto('/?place=anime-room&lang=zh');
  await look(page, '矮沙发'); await look(page, '旧电视');
  await page.getByTestId('turn-right').click(); await look(page, '灯箱桌'); await page.getByTestId('turn-left').click();
  await look(page, '赛璐璐'); await choose(page, '你有没有见过一把钥匙？'); await readToEnd(page);
  await expect(page.getByTestId('log')).toContainText('神户小鸟');
});
