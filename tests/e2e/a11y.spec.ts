import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { btn, choose, openAlbumToEnd, openMap, readToEnd, settle, takeKey } from './steps.ts';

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
const NINE = ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room', 'fore'].map((r) => `${r}-key`);
for (const lang of ['zh', 'en']) test(`动力室、船长室、最后一页和结局后的地图（${lang}）`, async ({ page }) => {
  test.setTimeout(40_000);
  await page.addInitScript((keys) => { localStorage.setItem('offshore.v1', JSON.stringify({ v: 1, started: true, seen: [], keys, visited: ['corridor', 'aft', 'fore'], ended: true, lang: 'zh', sound: false, paint: true })); }, NINE);
  await page.goto(`/?place=aft&lang=${lang}`); await page.getByTestId('turn-right').click(); await page.getByTestId('turn-right').click(); await page.getByTestId('near').getByRole('button').first().click(); await readToEnd(page, lang); expect(await violations(page)).toEqual([]);
  await page.goto(`/?place=fore&lang=${lang}`); await page.getByTestId('turn-right').click(); await page.getByTestId('near').locator('[data-talk="fore:log"]').click(); await readToEnd(page, lang); expect(await violations(page)).toEqual([]);
  await choose(page, lang === 'zh' ? '翻到最后一页。' : 'Turn to the last page.'); await expect(page.getByTestId('voyage')).toBeVisible(); expect(await violations(page)).toEqual([]); await page.keyboard.press('Escape');
  await btn(page, lang === 'zh' ? '地图' : 'Map').click(); for (const i of [0, 1]) { await page.locator('.floors button').nth(i).click(); expect(await violations(page)).toEqual([]); }
});
for (const lang of ['', 'en/']) for (const room of ['', 'record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room', 'writing', 'writing/loop', 'writing/heads', 'writing/self-control', 'about']) test(`直接看 ${lang}${room}`, async ({ page }) => {
  await page.goto(`/ashore/${lang}${room && `${room}/`}`, { referer: 'http://localhost:5191/' }); await page.waitForTimeout(500); expect(await violations(page)).toEqual([]);
});
for (const page_ of ['record-shop/#spare-9', 'en/record-shop/', 'screening-room/#film-1', 'bookshop/#book-3', 'en/bookshop/#book-1', 'workshop/#project-3', 'contemplation/#paper-1', 'en/contemplation/#paper-3', 'anime-room/#anime-3', 'en/anime-room/#anime-1', 'composition-room/', 'arcade/', 'en/arcade/#novel-1', 'arcade/#play-3', 'en/workshop/#project-1', 'writing/', 'writing/both/']) test(`直接看，东西多的时候 ${page_}`, async ({ page }) => {
  await page.goto(`http://localhost:5194/ashore/${page_}`); await page.waitForTimeout(500); expect(await violations(page)).toEqual([]);
});
