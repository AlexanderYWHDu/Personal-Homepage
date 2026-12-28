import { expect, test } from '@playwright/test';
import { btn } from './steps.ts';

test('人物页：四项属性、24 个技能，点开一个看介绍，一次只开一个', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh');
  await btn(page, '人物').click();
  const sheet = page.getByTestId('character');
  await expect(sheet.getByRole('heading', { level: 3 })).toHaveText([/智力\s*5/, /精神\s*4/, /体格\s*3/, /身手\s*3/]);
  await expect(sheet.getByTestId('skill')).toHaveCount(24);
  await sheet.getByRole('button', { name: '内陆帝国，5 / 5' }).click();
  await expect(sheet).toContainText('离海最远的那块地方');
  await sheet.getByRole('button', { name: '平衡感，3 / 5' }).click();
  await expect(sheet).toContainText('脚下稳不稳'); await expect(sheet).not.toContainText('离海最远的那块地方');
  await sheet.getByRole('button', { name: '平衡感，3 / 5' }).click();
  await expect(sheet).not.toContainText('脚下稳不稳');
});

test('手机上人物页能滚到最后一个技能，横向不溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 664 });
  await page.goto('/?place=record-shop&lang=en');
  await btn(page, /^Menu/).click(); await btn(page, 'Character').click();
  const last = page.getByTestId('skill').last();
  await last.click(); await expect(last).toBeInViewport();
  expect(await page.getByTestId('character').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});

test('标题页写着名字，网页标题也是', async ({ page }) => {
  for (const lang of ['zh', 'en']) {
    await page.goto(`/?lang=${lang}`);
    await expect(page.getByText('Alexander Du', { exact: true })).toBeVisible();
    await expect(page).toHaveTitle(/Alexander Du/);
  }
});

for (const lang of ['zh', 'en']) test(`电脑上菜单排成一行，不压住标题（${lang}）`, async ({ page }) => {
  await page.goto(`/?place=screening-room&lang=${lang}`);
  await page.getByTestId('near').getByRole('button').first().waitFor();
  const boxes = await page.locator('.items button').evaluateAll((all) => all.map((b) => b.getBoundingClientRect().toJSON() as DOMRect));
  expect(new Set(boxes.map((b) => b.y)).size).toBe(1);
  const h1 = (await page.locator('.stage h1').boundingBox())!;
  expect(h1.x + h1.width).toBeLessThan(Math.min(...boxes.map((b) => b.x)));
  expect(h1.height).toBeLessThan(40);
});
