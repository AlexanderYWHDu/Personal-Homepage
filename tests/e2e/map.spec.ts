import { expect, test, type Page } from '@playwright/test';
import { btn, openAlbumToEnd, openMap, preload, readToEnd, skipToShore, takeKey } from './steps.ts';

test('从岸边经地图走进唱片店，爵士先开口', async ({ page }) => {
  await skipToShore(page);
  await openMap(page);
  await page.getByRole('button', { name: /唱片店/ }).click();
  await expect(page.getByTestId('log')).toContainText('门在你身后合上');
});

test('拿到钥匙后灯亮，道具栏出现钥匙', async ({ page }) => {
  await takeKey(page);
  await openMap(page);
  await expect(page.getByRole('button', { name: /唱片店.*已点亮/ })).toBeVisible();
  await btn(page, '道具栏').click();
  await expect(page.getByTestId('key-slot')).toHaveCount(4);
  await btn(page, '唱片店的钥匙').click();
  await expect(page.getByTestId('items')).toContainText('匙柄是一张小唱片');
  await expect(page.getByTestId('items').locator('canvas[data-ready]')).toHaveCount(1);
});

test('拿到钥匙时弹出提示，能直接打开道具栏', async ({ page }) => {
  await takeKey(page, false);
  const found = page.getByTestId('key');
  await expect(found).toContainText('唱片店的钥匙');
  await expect(found).toContainText('道具栏');
  await expect(found.locator('canvas[data-ready]')).toHaveCount(1);
  await found.getByRole('button', { name: '打开道具栏' }).click();
  await expect(found).toHaveCount(0);
  await expect(page.getByTestId('items')).toContainText('匙柄是一张小唱片');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('items')).toHaveCount(0);
  await expect(page.getByTestId('log')).toContainText('唱片店的灯稳稳地亮了');
});

test('Esc 关闭面板并归还焦点', async ({ page }) => {
  await openMap(page);
  await btn(page, '道具栏').click();
  await expect(page.getByTestId('items')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('items')).toHaveCount(0);
  await expect(btn(page, '道具栏')).toBeFocused();
});

test('联系方式写着名字和 GitHub', async ({ page }) => {
  await openMap(page);
  await btn(page, '联系方式').click();
  const sheet = page.getByTestId('contact');
  await expect(sheet).toContainText('Alexander Du');
  await expect(sheet.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/AlexanderYWHDu');
});

test('不支持 WebGL 时显示联系方式面板', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/?lang=zh');
  await expect(page.getByTestId('contact')).toBeVisible();
  await expect(page.getByTestId('contact')).toContainText('WebGL 2');
  await expect(page.getByTestId('contact')).toContainText('Alexander Du');
});

/** How light a square of the picture is; `down` is how far from the top its middle lies. */
async function brightness(page: Page, size = 20, down = 0.5): Promise<number> {
  const box = (await page.getByTestId('stage').boundingBox())!;
  const png = await page.screenshot({ clip: { x: box.width / 2 - size / 2, y: box.height * down - size / 2, width: size, height: size } });
  return page.evaluate(async ({ src, size }) => {
    const image = await createImageBitmap(await (await fetch(src)).blob());
    const g = new OffscreenCanvas(size, size).getContext('2d')!;
    g.drawImage(image, 0, 0);
    const d = g.getImageData(0, 0, size, size).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += (d[i]! + d[i + 1]! + d[i + 2]!) / 3;
    return sum / size ** 2;
  }, { src: `data:image/png;base64,${png.toString('base64')}`, size });
}

test('上下文丢失后恢复，影子也在，画面和之前一样', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?place=record-shop&lang=zh');
  await page.getByTestId('near').getByRole('button', { name: '爵士' }).waitFor();
  await page.getByTestId('turn-right').click(); await page.waitForTimeout(500); const was = await brightness(page, 200, 0.85);
  await page.evaluate(async () => {
    const wait = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
    const lose = document.querySelector('canvas')!.getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
    await wait(300); lose.loseContext(); await wait(300); lose.restoreContext(); await wait(700);
  });
  expect(was).toBeGreaterThan(8); expect(Math.abs(await brightness(page, 200, 0.85) - was) / was).toBeLessThan(0.05);
});

test('横屏手机能走到选项', async ({ page }) => {
  await page.setViewportSize({ width: 812, height: 375 });
  await openAlbumToEnd(page);
  await expect(page.getByTestId('choices').getByRole('button').last()).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(812);
});

test('竖屏手机上菜单收起来，点开能去地图', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?place=record-shop&lang=zh');
  await expect(btn(page, '地图')).toBeHidden();
  await btn(page, /^菜单/).click();
  await btn(page, '地图').click();
  await expect(page.getByTestId('map')).toBeVisible();
  for (const b of await page.getByTestId('map').locator('.node').all()) {
    const box = (await b.boundingBox())!;
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.x + box.width).toBeLessThanOrEqual(390);
  }
});

for (const [width, height] of [[390, 664], [360, 640], [375, 553]] as const) {
  test(`手机 ${width}×${height}：菜单每一项都点得到`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    for (const lang of ['zh', 'en']) {
      await page.goto(`/?place=record-shop&lang=${lang}`);
      await btn(page, /^(菜单|Menu)/).click(); await expect(page.locator('.items > *')).toHaveCount(9);
      const covered = await page.locator('.items > *').evaluateAll((all) => all.filter((b) => {
        const r = b.getBoundingClientRect();
        return r.left < 0 || r.right > innerWidth || !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }).map((b) => b.textContent));
      expect(covered, lang).toEqual([]);
    }
  });
}

test('手机上三把钥匙都画得出来，只有选中的那把在动', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await preload(page, ['record-shop-key', 'bookshop-key', 'screening-room-key']);
  await page.goto('/?place=record-shop&lang=zh');
  await btn(page, /^菜单/).click();
  await btn(page, '道具栏').click();
  const items = page.getByTestId('items');
  await expect(items.locator('canvas[data-ready]')).toHaveCount(3);
  await expect(items.locator('canvas[data-live]')).toHaveCount(1);
  await items.getByRole('button', { name: '书店的钥匙' }).click();
  await expect(items).toContainText('两页都空着');
  await expect(items.getByRole('button', { name: '书店的钥匙' }).locator('canvas[data-live]')).toHaveCount(1);
  await expect(items.locator('canvas[data-live]')).toHaveCount(1);
});

test('打开道具栏时画得慢，不算在房间头上', async ({ page }) => {
  test.setTimeout(60_000);                                                            // it has to sit through some 400 frames
  await page.addInitScript(() => {                                                    // every frame seems to take 30 ms, whatever the machine
    const raf = window.requestAnimationFrame.bind(window);
    let clock = 0, frame = -1;
    window.requestAnimationFrame = (f) => raf((now) => { if (now !== frame) { frame = now; clock += 30; } f(clock); });
  });
  await preload(page, ['record-shop-key']);
  await page.goto('/?place=record-shop&lang=zh');
  await btn(page, '道具栏').click();
  const room = page.getByTestId('stage').locator('canvas');
  await room.evaluate((el) => new Promise<void>((ok) => { let n = 0; const f = () => (++n > 240 ? ok() : requestAnimationFrame(f)); f(); void el; }));
  await expect(room).toHaveAttribute('data-quality', '0');
  await page.keyboard.press('Escape');
  await expect(room).not.toHaveAttribute('data-quality', '0', { timeout: 25_000 });     // the same frames do count without the panel
});

test('面板盖着房间时，房间隔一帧才画一次', async ({ page }) => {
  await page.addInitScript(() => {                                                    // notes every frame in which the room's own canvas is drawn on
    const w = window as unknown as { drawn: number }, draw = WebGL2RenderingContext.prototype.drawArrays, elements = WebGL2RenderingContext.prototype.drawElements;
    let frame = 0, noted = -1; w.drawn = 0;
    const count = () => { frame++; requestAnimationFrame(count); }; requestAnimationFrame(count);
    const note = (gl: WebGL2RenderingContext) => { if ((gl.canvas as HTMLCanvasElement).closest('[data-testid=stage]') && noted !== frame) { noted = frame; w.drawn++; } };
    WebGL2RenderingContext.prototype.drawArrays = function (...a) { note(this); draw.apply(this, a); };
    WebGL2RenderingContext.prototype.drawElements = function (...a) { note(this); elements.apply(this, a); };
  });
  await page.goto('/?place=record-shop&lang=zh');
  await page.getByTestId('near').getByRole('button', { name: '爵士' }).waitFor();
  /** The share of 40 frames in which the room was drawn. */
  const share = () => page.evaluate(() => new Promise<number>((ok) => {
    const w = window as unknown as { drawn: number }, from = w.drawn; let n = 0;
    const f = () => (++n > 40 ? ok((w.drawn - from) / 40) : requestAnimationFrame(f)); requestAnimationFrame(f);
  }));
  expect(await share()).toBeGreaterThan(0.9);
  await btn(page, '人物').click();
  await page.waitForTimeout(200);
  const covered = await share();
  expect(covered).toBeGreaterThan(0.4); expect(covered).toBeLessThan(0.6);
});

const ALL = ['record-shop-key', 'bookshop-key', 'screening-room-key', 'workshop-key'];
const resume = async (page: Page) => { await page.goto('/'); await btn(page, '继续').click(); await page.getByTestId('map').waitFor(); };

test('没下去过，地图只有一层，道具栏四格', async ({ page }) => {
  await preload(page, ALL); await resume(page);
  await expect(btn(page, 'B1')).toHaveCount(0); await expect(page.locator('.node')).toHaveCount(5);
  await btn(page, '道具栏').click(); await expect(page.getByTestId('key-slot')).toHaveCount(4);
});
test('下去过一间：别的门还不认得，进过走廊以后都认得', async ({ page }) => {
  await preload(page, ALL, [], ['arcade']); await resume(page);
  await expect(btn(page, '地上')).toHaveAttribute('aria-pressed', 'true');
  await btn(page, 'B1').click(); await expect(btn(page, 'B1')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.node')).toHaveCount(7);
  await expect(btn(page, /^沉思阁/)).toBeDisabled(); await expect(btn(page, /^沉思阁/)).toContainText('没去过');
  await expect(page.getByTestId('map')).toContainText('走进走廊以后，别的门就都认得了。');
  await expect(btn(page, '锁着的门，北面')).toBeDisabled(); await expect(btn(page, '锁着的门，南面')).toBeDisabled();
});
test('在地下打开地图，停在 B1；八格钥匙', async ({ page }) => {
  await preload(page, ALL, [], ['arcade', 'corridor']); await page.goto('/?place=corridor&lang=zh'); await btn(page, '地图').click();
  await expect(btn(page, 'B1')).toHaveAttribute('aria-pressed', 'true');
  for (const name of [/^游戏厅/, /^沉思阁/, /^动漫房/, /^编曲间/, /^走廊/]) await expect(btn(page, name)).toBeEnabled();
  await expect(btn(page, /^游戏厅/)).toContainText('灯没亮'); await expect(page.getByTestId('map')).not.toContainText('走进走廊以后');
  await btn(page, '道具栏').click(); await expect(page.getByTestId('key-slot')).toHaveCount(8);
});
for (const [width, height] of [[375, 667], [390, 844], [812, 375]] as const) for (const lang of ['zh', 'en']) {
  test(`${width}×${height} ${lang}：B1 的七个地点不重叠，都在屏幕里`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await preload(page, ALL, [], ['arcade']); await page.goto(`/?lang=${lang}`); await btn(page, lang === 'zh' ? '继续' : 'Continue').click(); await btn(page, 'B1').click();
    const all = await page.locator('.node').evaluateAll((list) => list.map((n) => { const r = n.getBoundingClientRect(); return { name: n.textContent, x: r.x, y: r.y, r: r.right, b: r.bottom }; }));
    expect(all).toHaveLength(7);
    for (const a of all) { expect(a.x, a.name!).toBeGreaterThanOrEqual(0); expect(a.r, a.name!).toBeLessThanOrEqual(width); expect(a.y, a.name!).toBeGreaterThanOrEqual(0); expect(a.b, a.name!).toBeLessThanOrEqual(height); }
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) expect(a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b, `${a.name} / ${b.name}`).toBe(false);
  });
}

test('只用键盘下楼、过走廊、从另一间上来，焦点一直看得见', async ({ page }) => {
  test.setTimeout(40_000);
  await preload(page, ALL, ['record-shop:hatch', 'arcade:keeper', 'corridor:arrive', 'anime-room:keeper', 'anime-room:ladder', 'screening-room:keeper'], ['record-shop', 'arcade', 'corridor', 'anime-room']);
  /** The name of whatever has the focus; nothing if it's lost or out of sight. */
  const focus = () => page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return ''; const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth ? e.textContent || e.getAttribute('aria-label')! : ''; });
  const at = async (name: string) => { await expect(page.getByRole('heading', { level: 1 })).toContainText(name); await expect.poll(focus).not.toBe(''); await page.getByTestId('near').getByRole('button').first().waitFor(); expect(await focus()).not.toBe(''); };
  const press = async (name: string) => { for (let i = 0; i < 40; i++) { if (await focus() === name) { await page.keyboard.press('Enter'); return; } await page.keyboard.press('Tab'); } throw new Error(`按 Tab 走不到 ${name}`); };
  const face = async (name: string) => { for (let i = 0; i < 4 && !(await page.getByRole('heading', { level: 1 }).textContent())!.includes(name); i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); } };
  await page.goto('/?place=record-shop&lang=zh'); await page.getByTestId('near').getByRole('button').first().waitFor(); await press('地板上的暗格');
  await at('游戏厅'); await face('南 ·'); await press('门'); await page.keyboard.press('Space'); await page.keyboard.press('Space'); await page.waitForTimeout(450); await press('1去走廊。');
  await at('走廊'); await face('西 ·'); await press('动漫房'); await at('动漫房'); await face('南 ·'); await press('梯子');
  await at('放映室'); await press('地图'); await expect(page.getByTestId('map')).toBeVisible(); await expect.poll(focus).not.toBe('');
});

test('第一次进走廊，听完那段话，焦点也不丢', async ({ page }) => {
  await preload(page, ['record-shop-key'], ['record-shop:hatch', 'arcade:keeper'], ['record-shop', 'arcade']);
  await page.goto('/?place=arcade&lang=zh'); await page.getByTestId('near').getByRole('button').first().waitFor(); for (const _ of [1, 2]) { await page.getByTestId('turn-right').press('Enter'); await page.waitForTimeout(150); }
  await page.getByTestId('near').getByRole('button', { name: '门', exact: true }).press('Enter'); await readToEnd(page); await page.getByTestId('choices').getByRole('button', { name: '去走廊。' }).press('Enter');
  await expect(page.getByTestId('lines')).toContainText('铁灰色的走廊'); await readToEnd(page); await page.getByTestId('choices').getByRole('button').press('Enter');
  await expect(page.getByTestId('choices').getByRole('button')).toHaveCount(0); await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});
for (const [width, height] of [[768, 1024], [810, 1010], [820, 1180], [375, 553], [390, 844]] as const) for (const lang of ['zh', 'en']) {
  test(`${width}×${height} ${lang}：还没去过走廊，地图和那句说明都在屏幕里`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await preload(page, ALL, [], ['arcade']); await page.goto(`/?lang=${lang}`); await btn(page, lang === 'zh' ? '继续' : 'Continue').click(); await btn(page, 'B1').click();
    const hint = (await page.locator('.lost').boundingBox())!; expect(hint.y + hint.height).toBeLessThanOrEqual(height);
    const all = await page.locator('.node').evaluateAll((list) => list.map((n) => { const r = n.getBoundingClientRect(); return { name: n.textContent, x: r.x, y: r.y, r: r.right, b: r.bottom }; }));
    for (const [i, a] of all.entries()) { expect(a.b, a.name!).toBeLessThanOrEqual(hint.y + 2); for (const b of all.slice(i + 1)) expect(a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b, `${a.name} / ${b.name}`).toBe(false); }
  });
}
const seen = (page: Page) => page.evaluate(() => { const e = document.activeElement; return !e || e === document.body || !e.checkVisibility() ? '' : `${e.tagName} ${e.textContent}`; });
test('方向键转身，刚才那样东西不在眼前了，焦点回到房间的名字', async ({ page }) => {
  await page.goto('/?place=record-shop&lang=zh'); const first = page.getByTestId('near').getByRole('button').first(); await first.waitFor(); await page.keyboard.press('Tab'); await first.focus();
  await page.keyboard.press('ArrowRight'); await expect.poll(() => seen(page)).toMatch(/^H1 唱片店/); await page.keyboard.press('ArrowRight'); expect(await seen(page)).toMatch(/^H1 唱片店/);
});
test('从折叠菜单打开的面板，按 Esc 回到菜单里那一项；再按一次收起菜单', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }); await page.goto('/?place=record-shop&lang=zh'); await page.getByTestId('near').getByRole('button').first().waitFor();
  await page.locator('.fold').press('Enter'); await btn(page, '道具栏').press('Enter'); await expect(page.getByTestId('items')).toBeVisible(); await page.keyboard.press('Escape');
  await expect(page.getByTestId('items')).toHaveCount(0); expect(await seen(page)).toBe('BUTTON 道具栏'); await page.keyboard.press('Escape'); await expect(btn(page, '道具栏')).toBeHidden(); expect(await seen(page)).toMatch(/^BUTTON 菜单/);
});
