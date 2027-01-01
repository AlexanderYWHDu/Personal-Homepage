import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { btn, preload } from './steps.ts';

// Everything the rooms are painted with is got ready before anyone walks in, and is kept.
const site = validate(readContentDir('content')).content!, KEYS = site.keys.map((k) => k.id), OPEN = site.places.filter((p) => p.open).map((p) => p.id);
interface Counted { made: number; main: HTMLCanvasElement | null; slow: boolean; gone: WEBGL_lose_context }
/** Counts the programs made for the big canvas, wherever it is; and can hold them up, so that they are never done. */
const count = (page: Page, slow = false) => page.addInitScript((slow) => {
  const w = window as unknown as Counted; w.made = 0; w.main = null; w.slow = slow;
  const open = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown;
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, o?: WebGLContextAttributes) { if (o?.powerPreference === 'high-performance') w.main = this; return open.call(this, kind, o); } as typeof HTMLCanvasElement.prototype.getContext;
  const gl = WebGL2RenderingContext.prototype, link = gl.linkProgram, ask = gl.getProgramParameter;
  gl.linkProgram = function (p) { if (this.canvas === w.main) w.made++; link.call(this, p); };
  gl.getProgramParameter = function (p, what) { return what === 0x91b1 && w.slow && this.canvas === w.main ? false : ask.call(this, p, what); };
}, slow);
const made = (page: Page) => page.evaluate(() => (window as unknown as Counted).made);
const main = <T,>(page: Page, name: string) => page.evaluate((name) => { const c = (window as unknown as Counted).main; return c ? (c.dataset[name] ?? '') : ''; }, name) as Promise<T>;
const prepared = (page: Page) => expect.poll(async () => (await main<string>(page, 'prepared')).split(' ').sort().join(' '), { timeout: 30_000 }).toBe('indoors outdoors');
const near = (page: Page) => page.getByTestId('near').getByRole('button').first().waitFor({ state: 'attached' });
const complaints = (page: Page) => { const all: string[] = []; page.on('pageerror', (e) => all.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' || /THREE|GL_INVALID|WebGL/.test(m.text())) all.push(m.text()); }); return all; };
/** How much there is to see: the difference between the lightest and the darkest of the middle of the picture. */
const contrast = async (page: Page) => {
  const png = await page.screenshot({ clip: { x: 200, y: 200, width: 400, height: 300 } });
  return page.evaluate(async (src) => { const im = await createImageBitmap(await (await fetch(src)).blob()), g = new OffscreenCanvas(40, 30).getContext('2d')!; g.drawImage(im, 0, 0, 40, 30); const d = g.getImageData(0, 0, 40, 30).data, l = Array.from({ length: 1200 }, (_, i) => d[i * 4]! + d[i * 4 + 1]! + d[i * 4 + 2]!); return Math.max(...l) - Math.min(...l); }, `data:image/png;base64,${png.toString('base64')}`);
};
const toMap = async (page: Page) => { for (let i = 0; i < 60 && !await page.getByTestId('map').isVisible(); i++) { if (await btn(page, '地图').isVisible() && await btn(page, '地图').isEnabled()) await btn(page, '地图').click({ timeout: 2000 }).catch(() => {}); else await page.keyboard.press('Space'); await page.waitForTimeout(50); } await page.getByTestId('map').waitFor(); };

test('编译完以后，走遍 12 个地方、来回地图、指一样东西、用键盘选一样东西，主画布一份程序都不再编译', async ({ page }) => {
  test.setTimeout(120_000); const wrong = complaints(page); await count(page); await preload(page, KEYS, [], OPEN); await page.goto('/?place=shore&lang=zh'); await near(page); await prepared(page); await page.waitForTimeout(300);
  const before = await made(page); expect(before).toBeGreaterThan(20); expect(OPEN.length).toBe(12);
  for (const id of OPEN) {
    await toMap(page); const o = site.places.find((p) => p.id === id)!, go = page.getByTestId('map').getByRole('button', { name: new RegExp(`^${o.name.zh}`) }).first();
    for (const deck of ['地上', 'B1']) if (!await go.count()) await btn(page, deck).click(); await go.click(); await near(page);
    await page.mouse.move(640, 400); await page.mouse.move(500, 420); await page.getByTestId('near').getByRole('button').first().evaluate((b: HTMLElement) => b.focus()); await page.waitForTimeout(400);
    expect(await main(page, 'quality'), id).toBe('0'); expect(await made(page) - before, id).toBe(0);
  }
  expect(wrong).toEqual([]);
});

test('地图来回 20 次，程序数和贴图数不变', async ({ page }) => {
  test.setTimeout(90_000); await count(page); await preload(page, KEYS, [], OPEN); await page.goto('/?place=bookshop&lang=zh'); await near(page); await prepared(page);
  const look = async () => { await page.evaluate(() => { delete (window as unknown as Counted).main!.dataset.programs; }); await expect.poll(() => main(page, 'programs')).not.toBe(''); return [await main(page, 'programs'), await main(page, 'textures')]; };
  const back = async () => { await toMap(page); await page.getByTestId('map').getByRole('button', { name: /^书店/ }).first().click(); await near(page); };
  await back(); const was = await look(); expect(Number(was[0])).toBeGreaterThan(20); for (let i = 0; i < 20; i++) await back(); expect(await look()).toEqual(was);
});

test('标题一出来就点开始、马上跳过：岸边画得出来；两套都编完以后，画布还是原来的大小', async ({ page }) => {
  test.setTimeout(60_000); const wrong = complaints(page); await count(page); await page.goto('/?lang=zh'); await btn(page, '醒来').click(); await btn(page, '跳过').click(); await near(page); await expect.poll(() => contrast(page)).toBeGreaterThan(60);
  const size = () => page.locator('.picture canvas').evaluate((c: HTMLCanvasElement) => [c.width, c.height]), was = await size(); await prepared(page); await page.waitForTimeout(500);
  expect(await size()).toEqual(was); expect(was[0]).toBeGreaterThan(600); expect(await main(page, 'quality')).toBe('0'); expect(await contrast(page)).toBeGreaterThan(60); expect(wrong).toEqual([]);
});

test('走到睁眼那句还没编完：看得到载入提示，不是空画面；这时去地图，没有报错', async ({ page }) => {
  const wrong = complaints(page); await count(page, true); await page.goto('/?lang=zh'); await btn(page, '醒来').click(); const notice = page.locator('.loading');
  await expect(notice).toHaveCount(0);                             // still asleep: only the dark
  for (let i = 0; i < 40 && !await notice.count(); i++) { await page.keyboard.press('Space'); if (await page.getByTestId('choices').getByRole('button').count()) { await page.waitForTimeout(450); await page.getByTestId('choices').getByRole('button').first().click(); } await page.waitForTimeout(60); }
  await expect(notice).toBeVisible(); await expect(page.locator('.place')).toHaveClass(/dark/);
  await btn(page, '跳过').click(); await expect(notice).toBeVisible(); await btn(page, '地图').click(); await page.getByTestId('map').waitFor();
  await page.evaluate(() => { (window as unknown as Counted).slow = false; }); await prepared(page); await expect(page.getByTestId('map')).toBeVisible();
  await page.getByTestId('map').getByRole('button', { name: /^岸边/ }).first().click(); await near(page); await expect.poll(() => contrast(page)).toBeGreaterThan(60); expect(wrong).toEqual([]);
});

const lose = (page: Page) => page.evaluate(() => { const w = window as unknown as Counted; w.gone = w.main!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!; w.gone.loseContext(); });
for (const returns of [true, false]) test(`停在地图上时上下文丢了：${returns ? '回来的话进门正常' : '不回来，进门几秒后有“画面断了”，再试一次能接着玩'}`, async ({ page }) => {
  test.setTimeout(60_000); await count(page); await preload(page, KEYS, [], OPEN); await page.goto('/?place=bookshop&lang=zh'); await near(page); await prepared(page); await toMap(page); await lose(page); await page.waitForTimeout(5000); await expect(page.getByTestId('map')).toBeVisible();
  if (returns) await page.evaluate(() => (window as unknown as Counted).gone.restoreContext());
  await page.getByTestId('map').getByRole('button', { name: /^书店/ }).first().click();
  if (returns) { await near(page); await expect.poll(() => contrast(page)).toBeGreaterThan(60); await expect(page.getByText('画面断了')).toHaveCount(0); return; }
  await page.waitForTimeout(1500); await expect(page.getByText('画面断了')).toHaveCount(0); await expect(page.getByRole('alert')).toContainText('画面断了', { timeout: 6000 });
  await btn(page, '再试一次').click(); await near(page); await expect.poll(() => contrast(page)).toBeGreaterThan(60);
});

for (const [from, url] of [['标题页', '/?lang=zh'], ['一间房的链接', '/?place=bookshop&lang=zh']] as const) test(`显卡头两秒不答应（刚重新启动时会这样）：从${from}进来，不说画不出，等它好了照常进门`, async ({ page }) => {
  await page.addInitScript(() => { const open = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, o?: unknown) { return kind === 'webgl2' && performance.now() < 2000 ? null : open.call(this, kind, o); } as typeof HTMLCanvasElement.prototype.getContext; });
  await preload(page, KEYS, [], OPEN); await page.goto(url); if (from === '标题页') { await btn(page, '继续').click(); await page.getByTestId('map').getByRole('button', { name: /^书店/ }).first().click(); }
  await near(page); await expect.poll(() => contrast(page)).toBeGreaterThan(60); await expect(page.getByText('WebGL 2')).toHaveCount(0);
});

for (const [what, lost] of [['有一份程序没做成', false], ['编到一半画面丢了，一秒后回来', true]] as const) test(`${what}：${lost ? '自己接着编，门照样开' : '再试一次就好，不会从此哪间都进不去'}`, async ({ page }) => {
  await count(page); await preload(page, KEYS, [], OPEN);
  await page.addInitScript((lost) => {
    const w = window as unknown as Counted, gl = WebGL2RenderingContext.prototype, make = gl.createShader, link = gl.linkProgram; let n = 0, done = false;
    gl.createShader = function (kind) { const mine = this.canvas === w.main; return mine && (lost ? this.isContextLost() : ++n === 41) ? null : make.call(this, kind); };      // as some browsers answer while a picture is lost
    if (lost) gl.linkProgram = function (p) { link.call(this, p); if (this.canvas !== w.main || done || ++n !== 17) return; done = true; const e = this.getExtension('WEBGL_lose_context')!; e.loseContext(); setTimeout(() => e.restoreContext(), 1000); };
  }, lost);
  await page.goto('/?place=bookshop&lang=zh'); if (!lost) await page.locator('.loading').getByRole('button', { name: '再试一次' }).click();
  await near(page); await expect.poll(() => contrast(page)).toBeGreaterThan(60);
});
test('道具栏装满了，整页也只用两张 WebGL 画布：手机上岛不会被挤掉', async ({ page }) => {
  await page.addInitScript(() => { const all = new Set<WebGL2RenderingContext>(), open = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown; (window as unknown as { alive: () => number }).alive = () => [...all].filter((c) => !c.isContextLost()).length; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, o?: unknown) { const c = open.call(this, kind, o); if (kind === 'webgl2' && c) all.add(c as WebGL2RenderingContext); return c; } as typeof HTMLCanvasElement.prototype.getContext; });
  const alive = () => page.evaluate(() => (window as unknown as { alive: () => number }).alive());
  await preload(page, KEYS, [], OPEN); await page.goto('/?place=bookshop&lang=zh'); await near(page); expect(await alive()).toBe(1);
  await btn(page, '道具栏').click(); const drawn = page.getByTestId('items').locator('canvas[data-ready]'); await expect(drawn).toHaveCount(KEYS.length); expect(await alive()).toBe(2);
  const flat = await drawn.evaluateAll((all) => all.filter((c) => { const g = new OffscreenCanvas(20, 30).getContext('2d')!; g.drawImage(c as HTMLCanvasElement, 0, 0, 20, 30); const d = g.getImageData(0, 0, 20, 30).data, l = Array.from({ length: 600 }, (_, i) => d[i * 4]! + d[i * 4 + 1]! + d[i * 4 + 2]!); return Math.max(...l) - Math.min(...l) < 60; }).length); expect(flat, '每把钥匙都画出来了').toBe(0);
  await page.keyboard.press('Escape'); await expect(page.getByTestId('items')).toHaveCount(0); await expect.poll(alive).toBe(1);
});
test('每个地方的名字都读得清', async ({ page }) => {
  test.setTimeout(60_000); await preload(page, KEYS, [], OPEN); await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const id of ['shore', 'workshop', 'contemplation', 'fore']) { await page.goto(`/?place=${id}&lang=zh`); await near(page); await page.waitForTimeout(300); const turns = await page.getByTestId('turn-right').count() ? (id === 'shore' ? 2 : 4) : 1;
    for (let i = 0; i < turns; i++) { const h = page.locator('.stage h1'), ink = await h.evaluate((o) => { const c = getComputedStyle(o).color; (o as HTMLElement).style.color = 'transparent'; (o as HTMLElement).style.textShadow = 'none'; return c.match(/\d+/g)!.slice(0, 3).map(Number); }), png = (await h.screenshot()).toString('base64');
      const worst = await page.evaluate(async ([src, ink]) => { const im = await createImageBitmap(await (await fetch(src as string)).blob()), g = new OffscreenCanvas(im.width, im.height).getContext('2d')!; g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, im.width, im.height).data, lin = (v: number) => (v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, lum = (r: number, gr: number, b: number) => 0.2126 * lin(r) + 0.7152 * lin(gr) + 0.0722 * lin(b); let high = 0; const all: number[] = []; for (let i = 0; i < d.length; i += 4) all.push(lum(d[i]!, d[i + 1]!, d[i + 2]!)); all.sort((a, b) => a - b); high = all[Math.floor(all.length * 0.95)]!; const [r, gr, b] = ink as number[]; return (lum(r!, gr!, b!) + 0.05) / (high + 0.05); }, [`data:image/png;base64,${png}`, ink] as const);
      expect(worst, `${id} ${i}`).toBeGreaterThan(4.5); await h.evaluate((o) => { (o as HTMLElement).style.cssText = ''; }); if (turns > 1) { await page.getByTestId('turn-right').click(); await page.waitForTimeout(250); } } }
});

test('直接打开一间房：先有载入提示，再出现画面，没有报错', async ({ page }) => {
  const wrong = complaints(page); await count(page, true); await page.goto('/?place=bookshop&lang=zh'); await expect(page.locator('.loading')).toBeVisible(); await page.waitForTimeout(800); await expect(page.locator('.loading')).toBeVisible();
  await page.evaluate(() => { (window as unknown as Counted).slow = false; }); await near(page); await expect(page.locator('.loading')).toHaveCount(0); await expect.poll(() => contrast(page)).toBeGreaterThan(60); expect(wrong).toEqual([]);
});
