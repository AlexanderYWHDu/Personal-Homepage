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
  const near = page.getByTestId('near').getByRole('button');
  await expect(near).toHaveText(['海', '礁石']);
  await page.getByTestId('turn-right').click();
  await expect(near).toHaveText(['岛上的灯', '小路']);
  await near.filter({ hasText: '小路' }).click();
  await readToEnd(page);
  await page.getByTestId('choices').getByRole('button', { name: '沿着路走。' }).click();
  await expect(page.getByTestId('map')).toBeVisible();
});

test('醒来就转身，看见岛', async ({ page }) => {
  await page.goto('/?lang=zh');
  await btn(page, '醒来').click();
  for (const pick of ['睁开眼睛。', '站起来，转过身去。']) { await readToEnd(page); await page.getByTestId('choices').getByRole('button', { name: pick }).click(); }
  await expect(page.getByTestId('near').getByRole('button')).toHaveText(['岛上的灯', '小路']);
});

test('醒来去看瓶子：打开漂流瓶，读一只，未读数减一', async ({ page }) => {
  await page.goto('/?lang=zh');
  await btn(page, '醒来').click();
  for (const pick of ['睁开眼睛。', '走过去看看瓶子。']) { await readToEnd(page); await page.getByTestId('choices').getByRole('button', { name: pick }).click(); }
  const heap = page.getByTestId('bottles');
  await expect(heap.getByRole('listitem')).toHaveCount(3);
  await expect(heap.getByText('没读过')).toHaveCount(3);
  await heap.getByRole('button', { name: /自我介绍/ }).click();
  await expect(page.getByTestId('bottle')).toContainText('我叫 Alexander Du。');
  await btn(page, '回到瓶子堆').click();
  await expect(heap.getByText('没读过')).toHaveCount(2);
  await expect(heap.getByRole('button', { name: /自我介绍/ })).toBeFocused();
  await btn(page, '关上').click();
  await expect(btn(page, '漂流瓶，2 只没读过')).toBeVisible();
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
