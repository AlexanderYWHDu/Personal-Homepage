import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { btn, choose, openMap, readToEnd } from './steps.ts';

const c = validate(readContentDir('content')).content!;
const near = (page: Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
const look = async (page: Page, name: string) => { await near(page, name).click(); await readToEnd(page); };

test('点画框，看摘要，读全文，关掉以后回到对话', async ({ page }) => {
  await page.goto('/?place=contemplation&lang=zh'); await page.getByTestId('turn-left').click();
  await look(page, '自制是意志的骗局吗？——评尼采的主人道德');
  await choose(page, '看摘要。'); await expect(page.getByTestId('lines')).toContainText('最狡猾的骗局'); await readToEnd(page);
  const read = page.getByTestId('choices').getByRole('button', { name: '读全文。' }); await read.click();
  const paper = page.getByTestId('paper');
  await expect(paper).toContainText('只有英文'); await expect(paper).toContainText('2025'); await expect(paper.locator('[lang=en] h4').first()).toHaveText('The Function of Harmlessness');
  await expect(paper.locator('[lang=en] em').first()).toHaveText('The Genealogy of Morals');
  expect(await paper.evaluate((e) => [e.scrollTop, e.scrollWidth - e.clientWidth])).toEqual([0, 0]); expect(await paper.evaluate((e) => e.scrollHeight > e.clientHeight * 3)).toBe(true);
  await page.evaluate(() => document.fonts.load('17px "Source Serif 4 Variable"'));                                       // measured in its own type, not the stand-in
  const wide = await paper.locator('[lang=en] p').first().evaluate((p) => { const one = p.cloneNode() as HTMLElement; one.style.cssText = 'position:absolute;white-space:nowrap'; one.textContent = p.textContent!; p.after(one); const per = one.getBoundingClientRect().width / one.textContent!.length; one.remove(); return p.getBoundingClientRect().width / per; });
  expect(wide).toBeLessThanOrEqual(68);
  const foot = paper.getByText('extinguished it.'); await foot.scrollIntoViewIfNeeded(); await expect(foot).toBeInViewport(); await expect(paper.getByRole('button', { name: '关上' })).toBeInViewport();
  await page.keyboard.press('Escape'); await expect(paper).toHaveCount(0); await expect(read).toBeFocused();
  await choose(page, '放回墙上。'); await expect(near(page, '空画框')).toBeVisible();
});

test('“未回答”里能读到短文，读完能回到列表', async ({ page }) => {
  await page.goto('/?place=contemplation&lang=zh'); await near(page, '“未回答”').click();
  const all = page.getByTestId('thoughts'), one = all.getByRole('button', { name: '规则' });
  await expect(all.getByRole('listitem')).toHaveCount(c.thoughts.length); await one.click();
  await expect(all).toContainText('踩砖缝'); const back = all.getByRole('button', { name: '回到抽屉里' }); await expect(back).toBeFocused();
  await back.click(); await expect(one).toBeFocused();
  await btn(page, '关上').click(); await expect(page.getByTestId('lines')).toContainText('塞得满满的');
});

test('拉开“不该问”，拿到钥匙', async ({ page }) => {
  await page.goto('/?place=bookshop&lang=zh');
  await look(page, '地板上的暗格'); await choose(page, '掀开，下去。');
  await expect(page.getByTestId('lines')).toContainText('沙漏'); await readToEnd(page); await choose(page, '先看看别的。');
  await look(page, '“不该问”'); await choose(page, '拉开它。'); await readToEnd(page); await choose(page, '收好钥匙。');
  await expect(page.getByTestId('key')).toContainText('沉思阁的钥匙'); await btn(page, '收好').click();
  await expect(page.getByTestId('log')).toContainText('沉思阁的灯亮了'); await readToEnd(page); await choose(page, '继续。');
  await look(page, '“不该问”'); await expect(page.getByTestId('lines')).toContainText('空了');
  await openMap(page); await expect(btn(page, /沉思阁.*已点亮/)).toBeVisible();
});

test('手机上全文不横向溢出，能滚到底', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?place=contemplation&lang=zh'); await page.getByTestId('turn-left').click();
  await look(page, '理型的失败：反驳柏拉图的正义理型'); await btn(page, /读全文。/).click();
  const paper = page.getByTestId('paper'), foot = paper.getByText('Wiley-Blackwell'); await foot.scrollIntoViewIfNeeded(); await expect(foot).toBeInViewport();
  expect(await paper.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0);
});

test('看过三样东西，反问会说起抽屉', async ({ page }) => {
  await page.goto('/?place=contemplation&lang=zh');
  await look(page, '“已回答”'); await near(page, '“未回答”').click(); await btn(page, '关上').click(); await readToEnd(page);
  await page.getByTestId('turn-right').click(); await look(page, '烛台灯'); await page.getByTestId('turn-left').click();
  await look(page, '反问'); await choose(page, '你有没有见过一把钥匙？'); await expect(page.getByTestId('lines')).toContainText('三只抽屉，你拉开过几只？');
});
