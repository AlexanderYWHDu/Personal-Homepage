import { expect, test, type Page } from '@playwright/test';
import { btn, preload, takeKey } from './steps.ts';

test('拿到钥匙后，收好弹窗才出现提示，点开直接看', async ({ page }) => {
  await takeKey(page, false);
  const toast = page.getByTestId('toast');
  await expect(toast).toBeEmpty();
  await btn(page, '收好').click();
  await expect(toast).toContainText('漂来一只瓶子：循环播放');
  expect(await toast.evaluate((e) => e.contains(document.activeElement))).toBe(false);
  await toast.getByRole('button', { name: /循环播放/ }).click();
  await expect(page.getByTestId('bottle')).toContainText('听得最多的一张是《恋人へ》。');
  await btn(page, '关上').click();
  await expect(toast).toBeEmpty();
});

test('提示自己会收起，鼠标停着就不收', async ({ page }) => {
  test.setTimeout(30_000);                                                            // a pretend clock makes every click wait: ten seconds on a quiet machine
  await page.clock.install();
  await takeKey(page, false);
  await btn(page, '收好').click();
  const toast = page.getByTestId('toast'), open = toast.getByRole('button', { name: /循环播放/ });
  await open.hover();
  await page.clock.runFor(200);                                                       // effects run on the page's own clock
  await page.clock.fastForward(10_000);
  await expect(open).toBeVisible();
  await page.mouse.move(400, 400);
  await page.clock.runFor(200);
  await page.clock.fastForward(7_500);
  await expect(toast).toBeEmpty();
});

test('提示里有焦点时，鼠标路过再离开也不收', async ({ page }) => {
  test.setTimeout(30_000);
  await page.clock.install();
  await takeKey(page, false);
  await btn(page, '收好').click();
  const toast = page.getByTestId('toast'), open = toast.getByRole('button', { name: /循环播放/ });
  await open.focus();
  await open.hover(); await page.clock.runFor(200);
  await page.mouse.move(400, 400); await page.clock.runFor(200);
  await page.clock.fastForward(10_000);
  await expect(open).toBeFocused();
});

test('手机上打开菜单，提示不挡住里面的按钮', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await takeKey(page, false);
  await btn(page, '收好').click();
  await expect(page.getByTestId('toast')).toContainText('循环播放');
  await btn(page, /^菜单/).click();
  const covered = await page.locator('.items button').evaluateAll((all) => all.filter((b) => {
    const r = b.getBoundingClientRect();
    return [0.1, 0.5, 0.9].some((x) => !b.contains(document.elementFromPoint(r.x + r.width * x, r.y + r.height / 2)));
  }).map((b) => b.textContent));
  expect(covered).toEqual([]);
  await expect(page.getByTestId('toast')).toContainText('循环播放');
});

test('瓶子里的长网址会折行，单个换行照原样显示', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 664 });
  await page.goto('/?place=shore&lang=zh');
  await btn(page, /^菜单/).click(); await btn(page, /^漂流瓶/).click();
  await page.getByTestId('bottles').getByRole('button', { name: /自我介绍/ }).click();
  const got = await page.getByTestId('bottle').locator('div p').first().evaluate((p) => {
    const tall = (s: string) => { p.textContent = s; return p.getBoundingClientRect().height; };
    const one = tall('一行'), two = tall('一行\n又一行');
    tall(`https://example.com/${'a'.repeat(120)}`);
    const panel = p.closest('[data-testid=bottles]')!;
    return { rows: Math.round(two / one), over: panel.scrollWidth - panel.clientWidth };
  });
  expect(got).toEqual({ rows: 2, over: 0 });
});

test('可以手动关掉提示，瓶子仍然在', async ({ page }) => {
  await takeKey(page, false);
  await btn(page, '收好').click();
  await page.getByTestId('toast').getByRole('button', { name: '收起提示' }).click();
  await expect(page.getByTestId('toast')).toBeEmpty();
  await expect(btn(page, '漂流瓶，4 只没读过')).toBeVisible();
});

test('旧存档回来，瓶子补齐，不连着弹提示', async ({ page }) => {
  await preload(page, ['record-shop-key', 'bookshop-key']);
  await page.goto('/?place=bookshop&lang=zh');
  await expect(btn(page, '漂流瓶，5 只没读过')).toBeVisible();
  await expect(page.getByTestId('toast')).toBeEmpty();
});

test('手机上长正文能滚到底，横向不溢出；菜单按钮上看得出有没读的', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 553 });
  await page.goto('/?place=record-shop&lang=en');
  await btn(page, 'Menu, 3 unread bottles').click();
  await btn(page, 'Bottles, 3 unread').click();
  await page.getByTestId('bottles').getByRole('button', { name: /To whoever finds this/ }).click();
  const last = page.getByTestId('bottle').getByText(/You needn’t wait until the end/);
  await last.scrollIntoViewIfNeeded(); await expect(last).toBeInViewport();
  expect(await page.getByTestId('bottles').evaluate((e) => e.scrollWidth - e.clientWidth)).toBeLessThanOrEqual(0);
});

test('瓶口熏黑的写着，别的不写', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh'); await btn(page, '漂流瓶，3 只没读过').click(); const list = page.getByTestId('bottles');
  await list.getByRole('button', { name: /最近在做的事/ }).click(); await expect(list).toContainText('瓶口有一圈熏黑'); await list.locator('.back').click();
  await list.getByRole('button', { name: /写给捡到的人/ }).click(); await expect(list).not.toContainText('熏黑');
});
/** What has the focus, if it can be seen: its tag and its words. */
const focus = (page: Page) => page.evaluate(() => { const e = document.activeElement; return !e || e === document.body || !e.checkVisibility() ? '' : `${e.tagName} ${e.textContent}`; });
test('用键盘关掉或打开角落的提示，焦点留在看得见的地方', async ({ page }) => {
  await takeKey(page); const toast = page.getByTestId('toast'); await expect(toast).not.toBeEmpty();
  await toast.getByRole('button').first().press('Enter'); await expect(page.locator('dialog')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0); expect(await focus(page)).not.toBe('');
});
test('用键盘收起提示，焦点回到房间的名字', async ({ page }) => {
  await takeKey(page); const drop = page.getByTestId('toast').getByRole('button', { name: '收起提示' });
  for (let i = 0; i < 6 && await drop.isVisible(); i++) { await drop.press('Enter'); expect(await focus(page)).not.toBe(''); }
  await expect(page.getByTestId('toast')).toBeEmpty(); expect(await focus(page)).toContain('H1 唱片店');
});
