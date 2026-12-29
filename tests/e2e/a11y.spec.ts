import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, openAlbumToEnd, openMap, readToEnd, settle, takeKey } from './steps.ts';

async function violations(page: Page): Promise<string[]> {
  const { violations: found } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  return found.flatMap((v) => v.nodes.map((n) => `${v.id}: ${n.target.join(' ')}  ${n.any[0]?.message ?? ''}`));
}

test('标题', async ({ page }) => { await page.goto('/?lang=zh'); await btn(page, '醒来').waitFor(); expect(await violations(page)).toEqual([]); });
test('开场', async ({ page }) => { await page.goto('/?lang=zh'); await btn(page, '醒来').click(); await page.waitForTimeout(300); expect(await violations(page)).toEqual([]); });
test('唱片店', async ({ page }) => {
  await openAlbumToEnd(page);
  await settle(page);
  await page.getByTestId('choices').getByRole('button').last().click();
  await page.getByTestId('near').getByRole('button', { name: '红灯' }).click();       // earlier talk fades back
  await page.waitForTimeout(300);
  expect(await violations(page)).toEqual([]);
});
for (const [name, place, thing, last] of [['书店', 'bookshop', '《审判》', '红灯'], ['放映室', 'screening-room', '《一一》', '红灯'], ['工作室', 'workshop', '脑脊接口', '红灯'], ['游戏厅', 'arcade', '《SeaBed》', '红灯'], ['动漫房', 'anime-room', '《漂流少年》', '红灯']] as const) {
  test(name, async ({ page }) => {
    const near = (n: string) => page.getByTestId('near').getByRole('button', { name: n, exact: true });
    await page.goto(`/?place=${place}&lang=zh`);
    await page.keyboard.press('ArrowLeft');
    await near(thing).click();
    await readToEnd(page);
    expect(await violations(page)).toEqual([]);
    await page.getByTestId('choices').getByRole('button').last().click();
    await near(last).click();                                                         // earlier talk fades back
    await page.waitForTimeout(300);
    expect(await violations(page)).toEqual([]);
  });
}
test('走廊和 B1 地图', async ({ page }) => {
  await page.goto('/?place=corridor&lang=zh'); await page.getByTestId('near').getByRole('button').first().waitFor(); expect(await violations(page)).toEqual([]);
  await openMap(page); await expect(btn(page, 'B1')).toHaveAttribute('aria-pressed', 'true'); expect(await violations(page)).toEqual([]);
});
test('沉思阁和阅读面板', async ({ page }) => {
  await page.goto('/?place=contemplation&lang=zh'); const near = (n: string) => page.getByTestId('near').getByRole('button', { name: n, exact: true });
  await near('“未回答”').click(); expect(await violations(page)).toEqual([]);
  await page.getByTestId('thoughts').getByRole('button', { name: '规则' }).click(); expect(await violations(page)).toEqual([]); await btn(page, '关上').click();
  await page.getByTestId('turn-left').click(); await near('概念遗漏').click(); await readToEnd(page); await btn(page, /读全文。/).click();
  await expect(page.getByTestId('paper')).toBeVisible(); expect(await violations(page)).toEqual([]);
});
test('编曲间、曲目和“正在放”', async ({ page }) => {
  await page.goto('/?place=composition-room&lang=zh'); await page.getByTestId('near').getByRole('button', { name: '电脑' }).click(); const pc = page.getByTestId('tracks');
  await pc.getByRole('button', { name: '播放 尼采' }).click(); await expect(pc.getByRole('slider')).toBeVisible(); expect(await violations(page)).toEqual([]);
  await btn(page, '关上').click(); await expect(page.getByTestId('playing')).toContainText('尼采'); expect(await violations(page)).toEqual([]);
});
test('人物页', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh');
  await btn(page, '人物').click();
  await btn(page, /内陆帝国/).click();
  expect(await violations(page)).toEqual([]);
});
test('漂流瓶和提示', async ({ page }) => {
  await takeKey(page);
  await expect(page.getByTestId('toast')).toContainText('循环播放');
  expect(await violations(page)).toEqual([]);
  await btn(page, /^漂流瓶/).click();
  expect(await violations(page)).toEqual([]);
  await page.getByTestId('bottles').getByRole('button', { name: /写给捡到的人/ }).click();
  expect(await violations(page)).toEqual([]);
});
test('地图和道具栏', async ({ page }) => {
  await takeKey(page, false);
  await expect(page.getByTestId('key').locator('canvas[data-ready]')).toHaveCount(1);
  expect(await violations(page)).toEqual([]);
  await btn(page, '收好').click();
  await openMap(page);
  await page.waitForTimeout(2600);                                                    // the new lamp finishes kindling
  expect(await violations(page)).toEqual([]);
  await btn(page, '道具栏').click();
  expect(await violations(page)).toEqual([]);
});
