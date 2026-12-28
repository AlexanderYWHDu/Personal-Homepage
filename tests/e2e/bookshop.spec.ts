import { expect, test } from '@playwright/test';
import { btn, choose, openMap, readToEnd, skipToShore } from './steps.ts';

test('从地图走进书店，索引先开口，翻到最后一页拿到钥匙', async ({ page }) => {
  await skipToShore(page);
  await openMap(page);
  await btn(page, /书店/).click();
  await readToEnd(page);
  await expect(page.getByTestId('log')).toContainText('本店收过很多不写名字的东西');
  await choose(page, '先看看别的。');
  await page.getByTestId('turn-left').click();
  const book = page.getByTestId('near').getByRole('button', { name: '《逻辑哲学论》' });
  await book.click();
  await readToEnd(page);
  await choose(page, '翻到最后一页。');
  await readToEnd(page);
  await choose(page, '收好钥匙。');
  const found = page.getByTestId('key');
  await expect(found).toContainText('书店的钥匙');
  await expect(found.locator('canvas[data-ready]')).toHaveCount(1);
  await btn(page, '收好').click();
  await expect(page.getByTestId('log')).toContainText('书店的灯亮了');
  await readToEnd(page);
  await choose(page, '继续。');

  await openMap(page);
  await expect(btn(page, /书店.*已点亮/)).toBeVisible();
  await btn(page, /书店/).click();
  await page.getByTestId('turn-left').click();
  await book.click();
  await readToEnd(page);
  await choose(page, '翻到最后一页。');
  await readToEnd(page);
  await expect(page.getByTestId('log')).toContainText('页缝里留着一把钥匙的压痕');
  await choose(page, '放回架上。');
  await expect(found).toHaveCount(0);
});

test('看过三样东西还没找到，索引会指路', async ({ page }) => {
  await page.goto('/?place=bookshop&lang=zh');
  const near = (name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
  const look = async (name: string) => { await near(name).click(); await readToEnd(page); };
  await look('索引');
  await expect(page.getByTestId('choices')).not.toContainText('你有没有见过一把钥匙？');
  await page.getByTestId('turn-right').click();
  for (const thing of ['窄窗', '木梯', '绿灯']) await look(thing);
  await page.getByTestId('turn-left').click();
  await look('索引');
  await choose(page, '你有没有见过一把钥匙？');
  await readToEnd(page);
  await expect(page.getByTestId('log')).toContainText('《逻辑哲学论》。它的最后一页夹着东西');
});
