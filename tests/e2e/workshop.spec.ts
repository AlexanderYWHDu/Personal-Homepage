import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { btn, choose, openMap, readToEnd } from './steps.ts';

const near = (page: Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
const look = async (page: Page, name: string) => { await near(page, name).click(); await readToEnd(page); };
const lift = async (page: Page) => {
  await choose(page, '图纸能拿起来看看吗？');
  await readToEnd(page);
  await choose(page, '收好钥匙。');
  await expect(page.getByTestId('key')).toContainText('工作室的钥匙');
  await btn(page, '收好').click();
  await expect(page.getByTestId('log')).toContainText('工作室的灯亮了');
};

test('看过小车就想起来，从提示点开道具栏，小车在转', async ({ page }) => {
  await page.goto('/?place=workshop&lang=zh');
  await page.getByTestId('turn-right').click();
  await look(page, '工作台上的小车');
  const toast = page.getByTestId('toast');
  await expect(toast).toContainText('ROS2 小车');
  await toast.getByRole('button').first().click();
  const items = page.getByTestId('items'), thing = items.getByTestId('thing');
  await expect(items.getByRole('heading', { name: '物品' })).toBeVisible();
  await expect(thing).toHaveCount(1);
  await expect(thing.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  await expect(items.locator('canvas[data-live]')).toHaveCount(1);
  await expect(thing.locator('canvas[data-live][data-ready]')).toHaveCount(1);
  await expect(items).toContainText('一只一直在转的眼睛');
});

test('看过图纸，问草稿，拿到钥匙；图纸就平了', async ({ page }) => {
  await page.goto('/?place=workshop&lang=zh');
  await look(page, '草稿');
  await expect(page.getByTestId('choices')).not.toContainText('你画的是什么？');
  await look(page, '图纸');
  await look(page, '草稿');
  await choose(page, '你画的是什么？');
  await readToEnd(page);
  await lift(page);
  await look(page, '图纸');
  await expect(page.getByTestId('lines')).toContainText('图纸平了');
  await openMap(page);
  await expect(btn(page, /工作室.*已点亮/)).toBeVisible();
});

test('没碰过图纸，看过三样东西也能问出钥匙', async ({ page }) => {
  await page.goto('/?place=workshop&lang=zh');
  await look(page, '圆凳');
  await page.getByTestId('turn-right').click();
  await look(page, '大窗');
  await look(page, '工作台上的小车');
  await page.getByTestId('turn-left').click();
  await look(page, '草稿');
  await choose(page, '你有没有见过一把钥匙？');
  await readToEnd(page);
  await lift(page);
});

test('项目的外链打开仓库', async ({ page, context }) => {
  const url = validate(readContentDir('content')).content!.works.find((w) => w.id === 'learning-ros2')!.links[0]!.url;
  await context.route('https://github.com/**', (r) => r.fulfill({ contentType: 'text/html', body: 'ok' }));
  await page.goto('/?place=workshop&lang=zh');
  await page.getByTestId('turn-left').click();
  await look(page, 'ROS2 小车');
  const opened = context.waitForEvent('page');
  await choose(page, '去仓库看看。');
  expect((await opened).url()).toBe(url);
});
