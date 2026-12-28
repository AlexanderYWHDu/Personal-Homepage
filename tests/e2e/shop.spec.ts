import { expect, test } from '@playwright/test';
import { openAlbumToEnd } from './steps.ts';

test('首次打开就撑满窗口', async ({ page }) => {
  await page.goto('/?place=record-shop');
  const height = page.viewportSize()!.height;
  for (const id of ['log', 'stage']) expect(await page.getByTestId(id).boundingBox()).toMatchObject({ y: 0, height });
});

test('只用键盘也能听完一张专辑', async ({ page }) => {
  await openAlbumToEnd(page);
  await expect(page.getByTestId('choices').getByRole('button')).toHaveCount(3);
  await page.keyboard.press('3');
  await expect(page.getByTestId('choices').getByRole('button')).toHaveCount(0);
});

test('中途切换语言，历史和选项一起换', async ({ page }) => {
  await openAlbumToEnd(page);
  await page.getByTestId('lang').click();
  await expect(page.getByTestId('log')).toContainText('The corners have worn round.');
  await expect(page.getByTestId('choices')).toContainText('Put it on');
});

test('不请求第三方域名', async ({ page }) => {
  const out: string[] = [];
  page.on('request', (r) => { if (!/^(http:\/\/localhost|data:|blob:)/.test(r.url())) out.push(r.url()); });
  await page.goto('/?place=record-shop');
  await page.waitForLoadState('networkidle');
  expect(out).toEqual([]);
});

test('正在往上翻时，新的一行不抢滚动', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 360 });
  await openAlbumToEnd(page);
  const lines = page.getByTestId('lines');
  await lines.evaluate((e) => { e.scrollTop = 0; });
  await page.waitForTimeout(100);
  await page.keyboard.press('2');
  await page.waitForTimeout(100);
  expect(await lines.evaluate((e) => e.scrollTop)).toBe(0);
});

test('点画面里的东西会开口，焦点到对话栏', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(m.text()); });
  await page.goto('/?place=record-shop&lang=zh');
  await page.getByTestId('near').getByRole('button', { name: '爵士' }).waitFor();
  await page.waitForTimeout(400);
  const box = (await page.getByTestId('stage').boundingBox())!;
  await page.mouse.click(box.width * 0.37, box.height * 0.6);
  await expect(page.getByTestId('lines')).toBeFocused();
  await expect(page.getByTestId('log')).toContainText('门在你身后合上');
  expect(errors.filter((e) => /shader|program|GL_INVALID|THREE/i.test(e))).toEqual([]);
});
