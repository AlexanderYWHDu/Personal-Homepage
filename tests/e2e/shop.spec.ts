import { expect, test } from '@playwright/test';
import { btn, openAlbumToEnd, settle } from './steps.ts';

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

test('连点“往下听”不会误选冒出来的选项', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh');
  await page.keyboard.press('ArrowLeft');
  await page.getByTestId('near').getByRole('button', { name: '《恋人へ》' }).click();
  const b = (await btn(page, '往下听').boundingBox())!;
  for (let i = 0; i < 8; i++) { await page.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await page.waitForTimeout(110); }
  await expect(page.getByTestId('choices').getByRole('button')).toHaveCount(3);
  await settle(page);
  await btn(page, '放回墙上。').click();
  await expect(page.getByTestId('choices').getByRole('button')).toHaveCount(0);
});

test('点正在说话的东西是往下听，不是从头再来', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh');
  const jazzy = page.getByTestId('near').getByRole('button', { name: '爵士' });
  await jazzy.click(); await jazzy.click(); await jazzy.click();
  await expect(page.getByTestId('lines').locator('.line')).toHaveCount(3);
  await expect(page.getByText('门在你身后合上')).toHaveCount(1);
});

test('房间没载入成功时，菜单能用，也能再试', async ({ page }) => {
  await page.route(/record-shop-.*\.js/, (r) => r.abort(), { times: 1 });
  await page.goto('/?place=record-shop&lang=zh');
  await expect(btn(page, '再试一次')).toBeVisible();
  await btn(page, '地图').click({ trial: true });
  await btn(page, '再试一次').click();
  await expect(page.getByTestId('near').getByRole('button', { name: '爵士' })).toBeVisible();
});

test('字体迟迟不来，房间照样出现，等的时候菜单也能点', async ({ page }) => {
  await page.route(/\.woff2/, () => {});
  await page.goto('/?place=record-shop&lang=zh', { waitUntil: 'commit' });
  await btn(page, '地图').click({ trial: true, timeout: 1500 });
  await expect(page.getByTestId('near').getByRole('button', { name: '爵士' })).toBeVisible();
});
