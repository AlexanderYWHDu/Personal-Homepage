import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { btn, choose, openMap, readToEnd } from './steps.ts';

const c = validate(readContentDir('content')).content!;
const near = (page: Page, name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
const look = async (page: Page, name: string) => { await near(page, name).click(); await readToEnd(page); };
/** The songs the page has asked for, by file name. */
const songs = (page: Page) => { const got: string[] = []; page.on('request', (r) => { const m = /\/songs\/(.+)$/.exec(r.url()); if (m && !got.includes(m[1]!)) got.push(m[1]!); }); return got; };

test('点电脑，选一首，暂停，换一首，离开房间就停', async ({ page }) => {
  const asked = songs(page); await page.goto('/?place=composition-room&lang=zh'); await near(page, '电脑').click();
  const pc = page.getByTestId('tracks'); await expect(pc.getByRole('listitem')).toHaveCount(c.tracks.length); expect(asked).toEqual([]);
  await pc.getByRole('button', { name: '播放 柏拉图' }).click();
  const bar = pc.getByRole('slider'); await expect(bar).toHaveAttribute('aria-valuetext', /^0:0[1-9]，共 0:28$/); expect(asked).toEqual(['plato.mp3']);
  await bar.fill('20'); await expect(bar).toHaveAttribute('aria-valuetext', /^0:2[0-3]，共 0:28$/);
  await pc.getByRole('button', { name: '暂停 柏拉图' }).click(); const held = await bar.getAttribute('aria-valuetext'); await page.waitForTimeout(1200); expect(await bar.getAttribute('aria-valuetext')).toBe(held);
  await pc.getByRole('button', { name: '播放 萨特' }).click(); await expect(bar).toHaveAttribute('aria-valuetext', /^0:0[1-9]，共 1:28$/); await expect(pc.getByRole('button', { name: '播放 柏拉图' })).toBeVisible(); expect(asked).toEqual(['plato.mp3', 'sartre.mp3']);
  const playing = page.getByTestId('playing'); await expect(playing).toBeEmpty();
  await btn(page, '关上').click(); await expect(playing).toContainText('正在放：萨特'); await expect(page.getByTestId('lines')).toBeFocused(); await readToEnd(page); await expect(page.getByTestId('lines')).toContainText('桌面很空');
  await page.getByTestId('turn-left').click(); await expect(playing).toContainText('萨特'); await openMap(page); await expect(playing).toBeEmpty();
  await btn(page, /^编曲间/).click(); await near(page, '电脑').click(); await expect(pc.getByRole('listitem')).toHaveCount(c.tracks.length); await expect(pc.getByRole('slider')).toHaveCount(0); await btn(page, '关上').click(); await expect(near(page, '电脑')).toBeFocused();
});

test('“正在放”那一条能把曲子停掉，键盘也行', async ({ page }) => {
  await page.goto('/?place=composition-room&lang=en'); await near(page, 'Computer').click();
  await page.getByTestId('tracks').getByRole('button', { name: 'Play Nietzsche' }).press('Enter'); await page.keyboard.press('Escape');
  const playing = page.getByTestId('playing'); await expect(playing).toContainText('Playing: Nietzsche');
  await playing.getByRole('button', { name: 'Stop' }).press('Enter'); await expect(playing).toBeEmpty(); expect(await page.evaluate(() => document.activeElement?.tagName)).toBe('BUTTON');
});

test('音频打不开时，那一行写着放不出来，别的还能放', async ({ page }) => {
  let broken = true; await page.route('**/songs/nietzsche.mp3', (r) => (broken ? r.fulfill({ status: 404 }) : r.continue()));
  await page.goto('/?place=composition-room&lang=zh'); await near(page, '电脑').click(); const pc = page.getByTestId('tracks'), row = pc.getByRole('listitem').filter({ hasText: '尼采' });
  await row.getByRole('button').click(); await expect(row).toContainText('放不出来');
  await pc.getByRole('button', { name: '播放 本雅明' }).click(); await expect(pc.getByRole('slider')).toHaveAttribute('aria-valuetext', /共 2:14/); await expect(row).not.toContainText('放不出来');
  broken = false; await row.getByRole('button').click(); await expect(pc.getByRole('slider')).toHaveAttribute('aria-valuetext', /共 1:23/);
});

test('弹音阶，拿到钥匙；道具栏里有键盘和耳机', async ({ page }) => {
  test.setTimeout(30_000);                                         // a long way: two rooms, three things, a key and the drawer
  await page.goto('/?place=workshop&lang=zh'); await look(page, '地板上的暗格'); await choose(page, '掀开，下去。');
  await expect(page.getByTestId('lines')).toContainText('防尘布'); await readToEnd(page); await choose(page, '先看看别的。');
  await look(page, '耳机'); await choose(page, '先看看别的。'); await look(page, 'MIDI 键盘');
  await choose(page, '弹一遍音阶。'); await expect(page.getByTestId('lines')).toContainText('第七个不动'); await readToEnd(page); await choose(page, '看看那个键下面。'); await readToEnd(page); await choose(page, '收好钥匙。');
  await expect(page.getByTestId('key')).toContainText('编曲间的钥匙'); await btn(page, '收好').click(); await expect(page.getByTestId('log')).toContainText('编曲间的灯亮了'); await readToEnd(page); await choose(page, '先看看别的。');
  await look(page, 'MIDI 键盘'); await expect(page.getByTestId('lines')).toContainText('每个键都按得下去'); await choose(page, '先看看别的。');
  await btn(page, '道具栏').click(); const items = page.getByTestId('items'); await expect(items.getByTestId('thing')).toHaveCount(2); await expect(items.locator('canvas[data-ready]')).toHaveCount(3);
  await items.getByRole('button', { name: '耳机' }).click(); await expect(items).toContainText('世界就只剩里面那一点声音');
});

test('手机上曲目放得下，按钮够大', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/?place=composition-room&lang=en'); await near(page, 'Computer').click();
  const pc = page.getByTestId('tracks'); await pc.getByRole('button', { name: 'Play Wittgenstein' }).click(); await expect(pc.getByRole('slider')).toBeVisible();
  expect(await pc.evaluate((e) => e.scrollWidth - e.clientWidth)).toBe(0); for (const b of await pc.getByRole('listitem').getByRole('button').all()) { const s = (await b.boundingBox())!; expect(Math.min(s.width, s.height)).toBeGreaterThanOrEqual(44); }
  await btn(page, 'Close').click(); const bar = (await page.getByTestId('playing').getByRole('button').boundingBox())!, log = (await page.getByTestId('log').boundingBox())!; expect(bar.y + bar.height).toBeLessThanOrEqual(log.y);
});

test('还没读出来时不说“正在放”；关着面板放不出来，也说一声', async ({ page }) => {
  let answer = () => {}; const held = new Promise<void>((ok) => { answer = ok; }); await page.route('**/songs/benjamin.mp3', async (r) => { await held; await r.fulfill({ status: 404 }); });
  await page.goto('/?place=composition-room&lang=zh'); await near(page, '电脑').click(); await page.getByTestId('tracks').getByRole('button', { name: '播放 本雅明' }).click(); await btn(page, '关上').click();
  const bar = page.getByTestId('playing'); await expect(bar).toContainText('正在读取：本雅明'); await expect(bar).not.toContainText('正在放');
  answer(); await expect(bar).toContainText('放不出来：本雅明'); await bar.getByRole('button', { name: '知道了' }).press('Enter'); await expect(bar).toBeEmpty();
});
