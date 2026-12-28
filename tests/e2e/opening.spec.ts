import { expect, test } from '@playwright/test';
import { btn, readToEnd, skipToShore } from './steps.ts';

test('新访客只有“醒来”', async ({ page }) => {
  await page.goto('/?lang=zh');
  await expect(btn(page, '醒来')).toBeVisible();
  await expect(btn(page, '继续')).toHaveCount(0);
});

test('走完开场到达岸边', async ({ page }) => {
  await page.goto('/?lang=zh');
  await btn(page, '醒来').click();
  await expect(page.getByTestId('near')).toHaveCount(0);
  for (const pick of ['再听一会儿。', '睁开眼睛。', '站起来。']) { await readToEnd(page); await page.getByTestId('choices').getByRole('button', { name: pick }).click(); }
  for (const n of ['海', '礁石', '远处的灯']) await expect(page.getByTestId('near').getByRole('button', { name: n })).toBeVisible();
});

test('跳过开场也到岸边', async ({ page }) => {
  await skipToShore(page);
  await expect(btn(page, '跳过')).toHaveCount(0);
});

test('刷新后“继续”回到地图', async ({ page }) => {
  await skipToShore(page);
  await page.goto('/?lang=zh');
  await btn(page, '继续').click();
  await expect(page.getByTestId('map')).toBeVisible();
});

test('重新开始要确认，取消则保留进度', async ({ page }) => {
  await skipToShore(page);
  await page.goto('/?lang=zh');
  await btn(page, '重新开始').click();
  await btn(page, '取消').click();
  await expect(btn(page, '继续')).toBeVisible();
  await btn(page, '重新开始').click();
  await btn(page, '忘掉').click();
  await expect(btn(page, '醒来')).toBeVisible();
});
