import { expect, test } from '@playwright/test';
import { btn, readToEnd, skipToShore } from './steps.ts';

const ISLAND = ['唱片店', '书店', '放映室', '工作室', '岛上的灯', '小路', '前头的凸起'];

test('新访客只有“醒来”', async ({ page }) => {
  await page.goto('/?lang=zh');
  await expect(btn(page, '醒来')).toBeVisible();
  await expect(btn(page, '继续')).toHaveCount(0);
});

test('标题页说清楚这是谁的主页、灵感从哪来，还有仓库链接；各种屏幕上都放得下', async ({ page }) => {
  for (const played of [false, true]) for (const [lang, width, height] of [['zh', 1280, 720], ['en', 1280, 720], ['en', 390, 844], ['zh', 375, 667], ['en', 320, 568], ['zh', 320, 568], ['en', 812, 375], ['en', 844, 390]] as const) {
    await page.setViewportSize({ width, height }); await page.goto(`/?lang=${lang}`);
    if (played) { await page.evaluate((s) => localStorage.setItem('offshore.v1', s), JSON.stringify({ v: 1, started: true, lang })); await page.reload(); await expect(btn(page, lang === 'zh' ? '继续' : /^(Resume|Continue|Go on)/)).toBeVisible(); }
    const about = page.locator('.title .about'); await expect(about).toContainText(lang === 'zh' ? '极乐迪斯科' : 'Disco Elysium');
    const link = about.getByRole('link'); await expect(link).toHaveAttribute('href', 'https://github.com/AlexanderYWHDu/Personal-Homepage'); await expect(link).toHaveAttribute('rel', 'noopener');
    const boxes = await page.evaluate(() => ['.about', '.name', 'nav'].map((s) => { const r = document.querySelector(`.title ${s}`)!.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom] as const; }));
    for (const [l, t, r, b] of boxes) { expect(l).toBeGreaterThanOrEqual(0); expect(t).toBeGreaterThanOrEqual(0); expect(r).toBeLessThanOrEqual(width); expect(b).toBeLessThanOrEqual(height); }
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3], `${lang} ${width}`).toBe(false);
  }
});

test('走完开场到达岸边', async ({ page }) => {
  await page.goto('/?lang=zh');
  await btn(page, '醒来').click();
  await expect(page.getByTestId('near')).toHaveCount(0);
  for (const pick of ['再听一会儿。', '睁开眼睛。', '站起来。']) { await readToEnd(page); await page.getByTestId('choices').getByRole('button', { name: pick }).click(); }
  const near = page.getByTestId('near').getByRole('button');
  await expect(near).toHaveText(['海', '礁石', '沙滩上的瓶子']);
  await page.getByTestId('turn-right').click();
  await expect(near).toHaveText(ISLAND);
  await near.filter({ hasText: '小路' }).click();
  await readToEnd(page);
  await page.getByTestId('choices').getByRole('button', { name: '沿着路走。' }).click();
  await expect(page.getByTestId('map')).toBeVisible();
});

test('醒来就转身，看见岛', async ({ page }) => {
  await page.goto('/?lang=zh');
  await btn(page, '醒来').click();
  for (const pick of ['睁开眼睛。', '站起来，转过身去。']) { await readToEnd(page); await page.getByTestId('choices').getByRole('button', { name: pick }).click(); }
  await expect(page.getByTestId('near').getByRole('button')).toHaveText(ISLAND);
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

test('转身点唱片店，直接进门，爵士先开口', async ({ page }) => {
  await skipToShore(page);
  await page.getByTestId('turn-right').click();
  await page.getByTestId('near').getByRole('button', { name: '唱片店' }).click();
  await expect(page.locator('.stage h1')).toContainText('唱片店');
  await readToEnd(page);
  await expect(page.getByTestId('lines')).toContainText('爵士');
});

test('读完瓶子关上，岸边还在原地；再点沙滩还能看', async ({ page }) => {
  await skipToShore(page);
  const sand = page.getByTestId('near').getByRole('button', { name: '沙滩上的瓶子' });
  await sand.click();
  await page.getByTestId('bottles').getByRole('button', { name: /最近在做的事/ }).click();
  await btn(page, '关上').click();
  await expect(page.getByTestId('lines')).toContainText('沙子只有这么一小片');
  await sand.click();
  await expect(page.getByTestId('bottles').getByText('没读过')).toHaveCount(2);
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
