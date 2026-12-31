import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

// The ways from the game to the pages under ashore/
const site = validate(readContentDir('content')).content!, ROOMS = site.places.filter((p) => p.open && p.key).map((p) => p.id);
const save = (page: Page, more: object = {}) => page.addInitScript((s) => localStorage.setItem('offshore.v1', s), JSON.stringify({ v: 1, started: true, seen: [], keys: [], visited: ['corridor'], lang: 'zh', sound: false, paint: false, ...more }));
const ashore = (page: Page, name: string | RegExp = /^(直接看|Just browse)/) => page.getByRole('link', { name });
const path = (page: Page) => ashore(page).evaluate((a: HTMLAnchorElement) => new URL(a.href).pathname);

for (const played of [false, true]) test(`标题页：“直接看”在当前标签页打开，跟着语言（${played ? '玩过' : '没玩过'}）`, async ({ page }) => {
  if (played) await save(page);
  for (const [lang, to] of [['zh', '/ashore/'], ['en', '/ashore/en/']] as const) { await page.goto(`/?lang=${lang}`); await expect(ashore(page)).toHaveCount(1); await expect(ashore(page)).not.toHaveAttribute('target', /./); await ashore(page).click(); await expect(page).toHaveURL(new RegExp(`5191${to}$`)); await expect(page.locator('h1')).toBeVisible(); }
});
for (const [width, height] of [[1280, 720], [390, 844], [320, 640]] as const) test(`标题页：“直接看”和“醒来”一样大，旁边说明不用玩，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  for (const [lang, wake, says] of [['zh', '醒来', '不用玩'], ['en', 'Wake up', 'No game']] as const) {
    await page.goto(`/?lang=${lang}`); const look = (e: Element) => [getComputedStyle(e).fontSize, getComputedStyle(e).color]; expect(await ashore(page).evaluate(look)).toEqual(await page.getByRole('button', { name: wake }).evaluate(look));
    await expect(ashore(page)).toBeInViewport({ ratio: 1 }); await expect(ashore(page).getByText(says)).toBeVisible(); expect((await ashore(page).boundingBox())!.height).toBeGreaterThanOrEqual(44); if (width === 1280) expect((await ashore(page).boundingBox())!.height).toBe((await page.getByRole('button', { name: wake }).boundingBox())!.height);
  }
});
test('菜单：八间房各去自己那一页，别处去首页，都开新标签页', async ({ page, context }) => {
  test.setTimeout(40_000); await save(page, { keys: site.keys.map((k) => k.id) });
  for (const id of [...ROOMS, 'shore', 'corridor', 'aft', 'fore']) {
    await page.goto(`/?place=${id}&lang=en`); await expect(ashore(page), id).toHaveAttribute('target', '_blank'); await expect(ashore(page)).toHaveAttribute('rel', 'noopener'); expect(await path(page), id).toBe(ROOMS.includes(id) ? `/ashore/en/${id}/` : '/ashore/en/');
  }
  await page.goto('/?place=record-shop&lang=zh'); const [tab] = await Promise.all([context.waitForEvent('page'), ashore(page).click()]); await expect(tab).toHaveURL(/\/ashore\/record-shop\/$/); await expect(tab.locator('h1')).toHaveText('唱片');
  await page.getByRole('button', { name: '地图' }).click(); await page.getByTestId('map').waitFor(); expect(await path(page)).toBe('/ashore/');
});
test('菜单里的“直接看”在窄屏上收在菜单里', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await save(page); await page.goto('/?place=bookshop&lang=zh'); await expect(ashore(page)).toBeHidden(); await page.getByRole('button', { name: '菜单' }).click(); await expect(ashore(page)).toBeVisible(); expect((await ashore(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});
for (const lang of ['zh', 'en']) test(`菜单在 1280 宽是一行，不盖住房间名，两位数的瓶子没读也一样（${lang}）`, async ({ page }) => {
  test.setTimeout(60_000); await save(page, { bottles: site.bottles.slice(0, 12).map((b) => b.id), read: [], keys: site.keys.map((k) => k.id), sound: true });
  for (const id of ROOMS) {
    await page.goto(`/?place=${id}&lang=${lang}`); await page.getByTestId('turn-right').waitFor(); await expect(page.locator('.count')).toHaveText(/^\d\d$/);
    for (let i = 0; i < 4; i++) {
      const [rows, gap] = await page.evaluate(() => { const all = [...document.querySelectorAll('.tools .items > *')].map((e) => e.getBoundingClientRect()), h = document.createRange(); h.selectNodeContents(document.querySelector('.stage h1')!); return [new Set(all.map((r) => Math.round(r.top + r.height / 2))).size, Math.min(...all.map((r) => r.left)) - h.getBoundingClientRect().right] as const; });
      expect(rows, `${id} ${i}`).toBe(1); expect(gap, `${id} ${i}`).toBeGreaterThanOrEqual(8); await page.getByTestId('turn-right').click(); await page.waitForTimeout(60);
    }
  }
});
test('画不出 3D：“直接看”在联系方式上面，点得过去', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; }); await page.goto('/?lang=zh');
  const go = page.getByRole('link', { name: '直接看里面的东西，不用 3D' }); expect((await go.boundingBox())!.y).toBeLessThan((await page.getByRole('heading', { name: '联系方式' }).boundingBox())!.y); await expect(page.getByRole('button', { name: '再试一次' })).toHaveCount(0); await go.click(); await expect(page).toHaveURL(/5191\/ashore\/$/);
});
const lose = (page: Page) => page.evaluate(() => { const w = window as unknown as { gone: WEBGL_lose_context }; w.gone = document.querySelector<HTMLCanvasElement>('.stage canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!; w.gone.loseContext(); });
test('画面断了又自己接上：什么也不出', async ({ page }) => {
  await save(page); await page.goto('/?place=bookshop&lang=zh'); await page.getByTestId('near').getByRole('button').first().waitFor({ state: 'attached' }); await lose(page); await page.waitForTimeout(1500); await page.evaluate(() => (window as unknown as { gone: WEBGL_lose_context }).gone.restoreContext());
  await page.waitForTimeout(4500); await expect(page.getByTestId('stage')).toBeVisible(); await expect(page.getByText('画面断了')).toHaveCount(0);
});
test('画面断了的时候曲子在放：跟着停，不会关不掉', async ({ page }) => {
  await page.addInitScript(() => { const w = window as unknown as { sound: HTMLAudioElement }, Plain = window.Audio; window.Audio = class extends Plain { constructor() { super(); w.sound ??= this; } } as typeof Audio; });
  const quiet = () => page.evaluate(() => (window as unknown as { sound: HTMLAudioElement }).sound.paused);
  await save(page); await page.goto('/?place=composition-room&lang=zh'); await page.getByTestId('near').getByRole('button', { name: '电脑' }).click(); await page.getByRole('button', { name: '播放 萨特' }).click(); await expect.poll(quiet).toBe(false);
  await lose(page); await expect(page.getByRole('alert')).toContainText('画面断了', { timeout: 8000 }); await expect.poll(quiet).toBe(true);
});
test('画面断了没有接上：出现“直接看”和“再试一次”，再试能接着玩', async ({ page }) => {
  await save(page); await page.goto('/?place=bookshop&lang=zh'); await page.getByTestId('near').getByRole('button').first().waitFor({ state: 'attached' }); await lose(page); await page.waitForTimeout(1500); await expect(page.getByTestId('stage')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('画面断了', { timeout: 6000 }); await expect(page.getByRole('link', { name: '直接看里面的东西，不用 3D' })).toHaveAttribute('href', 'ashore/bookshop/'); await expect(page.getByText('WebGL 2')).toHaveCount(0);
  await page.getByRole('button', { name: '再试一次' }).click(); await expect(page.getByTestId('stage')).toBeVisible();
});
test.describe('没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('游戏页的说明里有直接看的链接，中英各一个', async ({ page }) => { for (const [name, to, h] of [['直接看', /\/ashore\/$/, '你好'], ['just browse', /\/ashore\/en\/$/, 'Hello']] as const) { await page.goto('/'); await expect(page.getByRole('link', { name, exact: true })).toBeInViewport(); await page.getByRole('link', { name, exact: true }).click(); await expect(page).toHaveURL(to); await expect(page.locator('h1')).toContainText(h); } });
});
test('全站找不到“靠岸”这个说法', () => { for (const f of ['content/ui.yaml', 'content/ashore.yaml', 'index.html']) expect(readFileSync(f, 'utf8').replace(/^\s*#.*$/gm, '').replace(/\.\/ashore\/|^ashore\w*:/gm, ''), f).not.toMatch(/靠岸|[Aa]shore/); });
