import { expect, test, type Page } from '@playwright/test';
import desk from '../../src/ashore/desk.json' with { type: 'json' };
import { articles } from '../../src/ashore/articles.ts';
import { rooms, SECTIONS } from '../../src/ashore/rooms.ts';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';

// The front page goes over to the visitor's language only for those who come from elsewhere
const INSIDE = { referer: 'http://localhost:5191/' };
const site = validate(readContentDir('content')).content!;

test.describe('没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('打得开，换语言停在同一页，去岛上是游戏的标题页', async ({ page }) => {
    await page.goto('/ashore/'); await expect(page.locator('h1')).toHaveText(/^你好/); await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.getByRole('link', { name: '去岛上' })).toHaveJSProperty('href', 'http://localhost:5191/?lang=zh');
    await page.getByRole('link', { name: 'English' }).click(); await expect(page).toHaveURL(/\/ashore\/en\/$/); await expect(page.locator('h1')).toHaveText(/^Hello/);
    await page.getByRole('link', { name: '中文' }).click(); await expect(page).toHaveURL(/5191\/ashore\/$/);
  });
});
test('脚本里没有 3D，也没有内容；样式和字体都到了', async ({ page }) => {
  const got: { url: string; text: string }[] = [], bad: string[] = [];
  page.on('response', async (r) => { if (r.status() >= 400) bad.push(r.url()); if (/\.js$/.test(r.url())) got.push({ url: r.url(), text: await r.text() }); }); page.on('pageerror', (e) => bad.push(e.message));
  await page.goto('/ashore/', { waitUntil: 'networkidle' });
  expect(got.length).toBeGreaterThan(0); for (const o of got) expect(o.text, o.url).not.toMatch(/WebGLRenderer|koibito-e/);
  expect(bad).toEqual([]); expect(await page.evaluate(() => [...document.fonts].some((f) => f.status === 'loaded' && /Noto Serif SC/.test(f.family)))).toBe(true);
});

const STRESS = 'http://localhost:5194', ROOMS = SECTIONS;
const COUNTS = Object.fromEntries(ROOMS.map((id) => [id, site.works.filter((w) => w.room === id).length]));
const shown = (page: Page) => page.locator('[data-work]:visible'), title = (page: Page) => shown(page).locator('h2');
const picks = (page: Page) => page.locator('[data-pick]'), nowPicked = (page: Page) => page.locator('[data-pick][aria-current]');
const wide = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const inView = (page: Page) => expect.poll(() => title(page).evaluate((e) => { const b = e.getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })).toBe(true);

test.describe('栏目页，没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('每一栏的作品一件不少，曲子有原生播放器', async ({ page }) => {
    for (const id of ROOMS) { await page.goto(`/ashore/${id}/`); await expect(shown(page), id).toHaveCount(COUNTS[id]!); }
    await expect(page.locator('audio:visible')).toHaveCount(site.tracks.length);
  });
});
test('点哪件看哪件，网址跟着变，刷新还在；后退离开这一页', async ({ page }) => {
  await page.goto('/ashore/'); await page.goto('/ashore/record-shop/'); await expect(shown(page)).toHaveCount(1); await expect(title(page)).toHaveText('恋人へ'); expect(new URL(page.url()).hash).toBe('');
  await picks(page).nth(1).click(); await expect(shown(page)).toHaveCount(1); await expect(title(page)).toHaveText('Ants From Up There'); await expect(page).toHaveURL(/#ants-from-up-there$/); await expect(nowPicked(page)).toHaveCount(1);
  await page.reload(); await expect(title(page)).toHaveText('Ants From Up There');
  await picks(page).nth(2).click(); await page.goBack(); await expect(page).toHaveURL(/\/ashore\/$/);
});
test('方向键换一件，焦点跟着走；回车把焦点交给标题', async ({ page }) => {
  await page.goto('/ashore/bookshop/'); await page.keyboard.press('ArrowRight'); await expect(page).toHaveURL(/#vipers-tangle$/);        // nothing has the focus yet
  await picks(page).nth(1).focus(); await page.keyboard.press('ArrowDown'); await expect(picks(page).nth(2)).toBeFocused(); await expect(shown(page)).toHaveAttribute('data-work', 'crime-and-punishment');
  await page.keyboard.press('Home'); await expect(picks(page).first()).toBeFocused(); await page.keyboard.press('Enter'); await expect(title(page)).toBeFocused();
});
test('链接里的编号不认识，停在第一件，没有报错；认识的就是那一件，换语言还是它', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message));
  await page.goto('/ashore/record-shop/#no-such'); await expect(shown(page)).toHaveAttribute('data-work', 'koibito-e');
  await page.goto('/ashore/'); await page.goto('/ashore/record-shop/#the-unattended'); await expect(shown(page)).toHaveAttribute('data-work', 'the-unattended');
  await page.getByRole('link', { name: 'English' }).click(); await expect(page).toHaveURL(/\/en\/record-shop\/#the-unattended$/); await expect(shown(page)).toHaveAttribute('data-work', 'the-unattended'); expect(bad).toEqual([]);
});
test('曲子能放、能停、能拖；换一首时上一首停下', async ({ page }) => {
  await page.goto('/ashore/composition-room/'); const row = (i: number) => page.locator('[data-track]').nth(i);
  await row(0).getByRole('button', { name: /^播放/ }).click(); await expect(row(0).getByRole('slider')).toBeVisible(); await expect(row(0).getByRole('button')).toHaveAccessibleName(/^暂停/);
  await row(0).getByRole('slider').fill('60'); await expect(row(0).locator('.far span')).toHaveText(/^1:0/);
  await row(1).getByRole('button').click(); await expect(row(1).getByRole('slider')).toBeVisible(); await expect(row(0).getByRole('slider')).toBeHidden(); await expect(row(0).getByRole('button')).toHaveAccessibleName(/^播放/);
  await row(1).getByRole('button').click(); await expect(row(1).getByRole('button')).toHaveAccessibleName(/^播放/);
});
test('曲子拿不到时说一句，再按还能再试', async ({ page }) => {
  let block = true; await page.route('**/*.mp3', (r) => (block ? r.abort() : r.continue())); await page.goto('/ashore/composition-room/'); const row = page.locator('[data-track]').first();
  await row.getByRole('button').click(); await expect(row.getByRole('status')).toHaveText('放不出来'); block = false; await row.getByRole('button').click(); await expect(row.getByRole('slider')).toBeVisible(); await expect(row.getByRole('status')).toHaveText('');
});
/** Lets a test reach the sound, which is nowhere in the page. */
const hear = (page: Page) => page.addInitScript(() => { const w = window as unknown as { sound: HTMLAudioElement }, Plain = window.Audio; window.Audio = class extends Plain { constructor() { super(); w.sound = this; } } as typeof Audio; });
const sound = (page: Page, does: 'pause' | 'play') => page.evaluate((d) => { void (window as unknown as { sound: HTMLAudioElement }).sound[d](); }, does);
test('耳机上按了暂停，按钮跟着变，再点一下就接着放；耳机上按播放也一样', async ({ page }) => {
  await hear(page); await page.goto('/ashore/composition-room/'); const button = page.locator('[data-track]').first().getByRole('button');
  await button.click(); await expect(page.locator('.tracks li.sounding')).toHaveCount(1); await sound(page, 'pause'); await expect(button).toHaveAccessibleName(/^播放/); await expect(page.locator('.tracks li.sounding')).toHaveCount(0);
  await button.click(); await expect(button).toHaveAccessibleName(/^暂停/); await sound(page, 'pause'); await expect(button).toHaveAccessibleName(/^播放/); await sound(page, 'play'); await expect(button).toHaveAccessibleName(/^暂停/);
});
test('一首曲子都没有，键盘和耳机还在', async ({ page }) => { await page.goto(`${STRESS}/ashore/composition-room/`); await expect(page.getByText('还空着')).toBeVisible(); await expect(page.locator('.instruments img')).toHaveCount(2); });
test('带编号的曲子：到了那一首，标出来', async ({ page }) => {
  const last = site.tracks.at(-1)!.id; await page.goto(`/ashore/composition-room/#${last}`); const row = page.locator(`#${last}`), other = page.locator('[data-track]').first();
  await expect(row).toBeInViewport(); const look = (l: typeof row) => l.evaluate((e) => { const s = getComputedStyle(e); return [s.backgroundColor, s.boxShadow, s.outlineStyle].join(); }); expect(await look(row)).not.toBe(await look(other));
});
test.describe('手机', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test('点了一件，细看滚进屏幕；带编号的链接也一样', async ({ page }) => {
    await page.goto('/ashore/arcade/'); await picks(page).last().click(); await expect(shown(page)).toHaveAttribute('data-work', 'muse-dash'); await inView(page);
    await page.goto('/ashore/'); await page.goto('/ashore/arcade/#rewrite'); await inView(page);
  });
  test('顶栏收成菜单，键盘打得开、关得掉；当前的栏目标出来', async ({ page }) => {
    await page.goto('/ashore/bookshop/'); const menu = page.locator('details.menu summary'), links = page.getByRole('navigation', { name: '菜单' }).getByRole('link');
    await expect(links).toHaveCount(0); await menu.focus(); await page.keyboard.press('Enter'); await expect(links).toHaveCount(12); await expect(page.locator('.menu [aria-current=page]')).toHaveText('书');
    await page.keyboard.press('Escape'); await expect(links).toHaveCount(0); await expect(menu).toBeFocused();
  });
});
for (const width of [390, 1280]) test(`二十件、很长的名字、没有作者和外链、扁的和高的封面都放得下，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const lang of ['', 'en/']) {
    await page.goto(`${STRESS}/ashore/${lang}record-shop/`); await expect(picks(page)).toHaveCount(20);
    for (const id of ['spare-1', 'spare-2', 'spare-3', 'spare-4', 'spare-17']) {
      await page.goto(`${STRESS}/ashore/${lang}record-shop/#${id}`); await expect(shown(page), id).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0);
      const real = shown(page).locator('img.cover'), ratio = { 'spare-3': 2, 'spare-4': 1 / 3 }[id];
      if (ratio) await expect.poll(() => real.evaluate((e: HTMLImageElement) => { const s = getComputedStyle(e); return e.naturalWidth && (s.objectFit === 'contain' || Math.abs(e.clientWidth / e.clientHeight - e.naturalWidth / e.naturalHeight) < 0.02); })).toBe(true);
    }
  }
  await page.goto(`${STRESS}/ashore/composition-room/`); await expect(page.locator('main')).toContainText('还空着'); expect(await wide(page)).toBeLessThanOrEqual(0);
});

const thing = (page: Page, id: string) => page.locator(`.thing[data-room="${id}"]`), LANGS = ['', 'en/'] as const;
type Box = { x: number; y: number; width: number; height: number };
const apart = (a: Box, b: Box) => a.x + a.width <= b.x + 0.5 || b.x + b.width <= a.x + 0.5 || a.y + a.height <= b.y + 0.5 || b.y + b.height <= a.y + 0.5;
for (const [width, height] of [[1920, 1080], [1280, 720], [900, 800], [390, 844], [320, 640]] as const) test(`主页，${width} 宽：八样东西的标签都看得见、互不重叠、不压着那段话；点东西本身去的是它的栏目`, async ({ page }) => {
  test.setTimeout(40_000); await page.setViewportSize({ width, height });
  for (const lang of LANGS) {
    await page.goto(`/ashore/${lang}`, INSIDE); await page.evaluate(() => document.fonts.ready); expect(await wide(page)).toBeLessThanOrEqual(0); await expect(page.locator('h1')).toBeInViewport(); await expect(page.locator('.thing')).toHaveCount(8);
    const tags = await page.locator('.tag').evaluateAll((l) => l.map((e) => { const { x, y, width, height } = e.getBoundingClientRect(); return { x, y, width, height }; })), hi = (await page.locator('.hi').boundingBox())!;
    tags.forEach((a, i) => { expect(a.x, `${i}`).toBeGreaterThanOrEqual(0); expect(a.x + a.width, `${i}`).toBeLessThanOrEqual(width); expect(apart(a, hi), `${lang}${i} 和那段话`).toBe(true); tags.slice(i + 1).forEach((b, k) => expect(apart(a, b), `${lang}${i} ${i + k + 1}`).toBe(true)); });
    // Where the thing itself is in full sight, and what a click there hits
    const lies = (width > 700 ? desk.wide : desk.tall).things as unknown as Record<string, { at: [number, number] }>;
    for (const id of ROOMS) { const hit = await page.evaluate(([x, y]) => { const p = document.querySelector('.painting')!; p.scrollIntoView(); let b = p.getBoundingClientRect(); scrollBy(0, b.top + (b.height * y!) / 100 - innerHeight / 2); b = p.getBoundingClientRect(); return document.elementFromPoint(b.left + (b.width * x!) / 100, b.top + (b.height * y!) / 100)?.closest<HTMLElement>('.thing')?.dataset.room; }, lies[id]!.at); expect(hit, `${lang}${id}`).toBe(id); }
  }
});
for (const width of [390, 900]) test(`主页，${width} 宽：打开菜单，每一项都在最上面；点“近况”跳过去，菜单也收起来`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 });
  for (const lang of LANGS) {
    await page.goto(`/ashore/${lang}`, INSIDE); await page.evaluate(() => document.fonts.ready); await page.locator('details.menu summary').click(); const links = page.locator('details.menu nav a'); await expect(links).toHaveCount(12);
    const under = await links.evaluateAll((l) => l.flatMap((a) => { const b = a.getBoundingClientRect(); return [0.05, 0.5, 0.95].filter((k) => document.elementFromPoint(b.left + b.width * k, b.top + b.height / 2)?.closest('a') !== a).map(() => a.textContent); })); expect(under, lang).toEqual([]);
    const covered = await page.locator('details.menu nav').evaluate((n) => { const b = n.getBoundingClientRect(), out: string[] = []; for (let x = b.left + 4; x < b.right; x += 12) for (let y = b.top + 4; y < Math.min(b.bottom, innerHeight); y += 12) { const e = document.elementFromPoint(x, y); if (e && !n.contains(e)) out.push(e.textContent!); } return [...new Set(out)]; }); expect(covered, lang).toEqual([]);
    await links.filter({ hasText: lang ? 'Now' : '近况' }).click(); await expect(page.locator('#now')).toBeInViewport(); await expect(page.locator('details.menu')).not.toHaveAttribute('open');
  }
});
for (const width of [1920, 1441, 1366, 1280, 1181, 1000, 390]) test(`主页：“做什么的”写得长，那段话也不压着画里的东西，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const lang of LANGS) {
    await page.goto(`${STRESS}/ashore/${lang}`, { referer: `${STRESS}/` }); await page.evaluate(() => document.fonts.ready); await expect(page.locator('.hi .who')).toBeVisible();
    const lies = Object.entries((width > 700 ? desk.wide : desk.tall).things as unknown as Record<string, { hit: [number, number][] }>).map(([id, o]) => [id, o.hit] as const);
    const under = await page.evaluate((all) => { const p = document.querySelector('.painting')!.getBoundingClientRect(), h = document.querySelector('.hi')!.getBoundingClientRect(); return all.filter(([, hit]) => hit.some(([x, y]) => { const a = p.left + (p.width * x) / 100, b = p.top + (p.height * y) / 100; return a > h.left && a < h.right && b > h.top && b < h.bottom; })).map(([id]) => id); }, lies);
    expect(under, `${lang}${width}`).toEqual([]); expect(await wide(page)).toBeLessThanOrEqual(0);
  }
});
test('主页：点画里的东西到它的栏目', async ({ page }) => {
  await page.goto('/ashore/'); const b = (await page.locator('.painting').boundingBox())!, [x, y] = desk.wide.things['anime-room'].at as [number, number]; await page.mouse.click(b.x + (b.width * x) / 100, b.y + (b.height * y) / 100); await expect(page).toHaveURL(/\/ashore\/anime-room\/$/);
});
test('主页：鼠标移上去、键盘走到，都说出里面有什么，整行放得下', async ({ page }) => {
  for (const [lang, width] of [['', 1280], ['en/', 1280], ['en/', 900], ['en/', 1920]] as const) {
    await page.setViewportSize({ width, height: 800 }); await page.goto(`/ashore/${lang}`, INSIDE);
    for (const [i, id] of ROOMS.entries()) {
      const t = thing(page, id), inside = t.locator('small'); await expect(inside).toBeHidden(); if (i % 2) await t.locator('.tag').hover(); else { await page.keyboard.press('Tab'); await t.focus(); } await expect(inside).toBeVisible(); await expect(inside).not.toBeEmpty();
      const b = (await inside.boundingBox())!; expect(b.x, `${lang}${width} ${id}`).toBeGreaterThanOrEqual(0); expect(b.x + b.width, `${lang}${width} ${id}`).toBeLessThanOrEqual(width); expect(await wide(page), `${lang}${width} ${id}`).toBeLessThanOrEqual(0); if (i % 2) await page.mouse.move(5, 300); else { await expect(t.locator('.tag')).toHaveCSS('outline-style', 'solid'); await t.blur(); }
    }
  }
});
test('主页：窗口窄，用鼠标移上去、键盘走到，也不把页面撑宽', async ({ page }) => {
  for (const width of [700, 640, 390, 320]) {
    await page.setViewportSize({ width, height: 800 }); await page.goto('/ashore/en/', INSIDE);
    for (const id of ROOMS) { const tag = thing(page, id).locator('.tag'); await tag.hover(); await expect(tag).toHaveCSS('background-color', 'rgb(20, 41, 47)'); expect(await wide(page), `${width} ${id}`).toBeLessThanOrEqual(0); await expect(tag.locator('small')).toBeHidden(); }
  }
});
test.describe('触屏', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  test('主页：没有那一行小字；每个标签按得到的地方不小于 44 像素高', async ({ page }) => {
    await page.goto('/ashore/'); await expect(page.locator('.tag small:visible')).toHaveCount(0); expect(await wide(page)).toBeLessThanOrEqual(0);
    for (const h of await page.locator('.tag').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height + 12))) expect(h).toBeGreaterThanOrEqual(44);
    await thing(page, 'composition-room').locator('.tag').tap(); await expect(page).toHaveURL(/composition-room\/$/);
  });
});
test('随便看看：五次不重样，去的都打得开，那一件就在眼前', async ({ page }) => {
  await page.goto('/ashore/'); let last = '';
  for (let i = 0; i < 5; i++) {
    const [r] = await Promise.all([page.waitForResponse((o) => o.request().isNavigationRequest() && o.url() !== 'http://localhost:5191/ashore/'), page.getByRole('button', { name: '随便看看' }).click()]); expect(r.status()).toBe(200); await page.waitForLoadState();
    const now = page.url(); expect(now).not.toBe(last); last = now; const id = decodeURIComponent(new URL(now).hash.slice(1)); if (id) await expect(page.locator(`#${id}`)).toBeVisible(); await page.goto('/ashore/');
  }
});
test('主页：最近放上来的六件，点了直接看到那一件；近况从顶栏到得了', async ({ page }) => {
  await page.goto('/ashore/'); const fresh = page.locator('.fresh li'); await expect(fresh).toHaveCount(6); const to = new URL(await fresh.nth(3).getByRole('link').evaluate((e: HTMLAnchorElement) => e.href)); await fresh.nth(3).scrollIntoViewIfNeeded(); const p = (await fresh.nth(3).locator('p').boundingBox())!; await page.mouse.click(p.x + 20, p.y + 10); await expect(page).toHaveURL(to.href); await expect(shown(page)).toHaveAttribute('data-work', to.hash.slice(1));
  await page.getByRole('link', { name: '近况' }).first().click(); await expect(page).toHaveURL(/\/ashore\/#now$/); await expect(page.locator('#now')).toBeInViewport();
});
test.describe('主页，没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('没有按了没用的按钮，其余都在，标签点得过去', async ({ page }) => { await page.goto('/ashore/'); await expect(page.getByRole('button')).toHaveCount(0); await expect(page.locator('.fresh li')).toHaveCount(6); await expect(page.locator('.thing')).toHaveCount(8); await thing(page, 'bookshop').locator('.tag').click(); await expect(page).toHaveURL(/bookshop\/$/); });
});
test('RSS：两种语言都读得懂，每一条都打得开；开头那几页都写着地址', async ({ page }) => {
  await page.goto('/ashore/'); for (const lang of LANGS) {
    const got = await page.evaluate(async (at) => { const r = await fetch(at), d = new DOMParser().parseFromString(await r.text(), 'text/xml'); return { type: r.headers.get('content-type'), broken: !!d.querySelector('parsererror'), links: [...d.querySelectorAll('item > link')].map((e) => e.textContent!), dates: [...d.querySelectorAll('pubDate')].map((e) => Date.parse(e.textContent!)) }; }, `/ashore/${lang}feed.xml`);
    expect(got.type).toMatch(/xml/); expect(got.broken).toBe(false); expect(got.links.length).toBeGreaterThan(10); expect(got.dates).not.toContain(NaN); for (const u of new Set(got.links.map((l) => `/ashore/${l.split('/ashore/')[1]!.split('#')[0]}`))) expect((await page.request.get(u)).status(), u).toBe(200);
    await expect(page.locator('link[type="application/rss+xml"]')).toHaveJSProperty('href', `http://localhost:5191/ashore/${lang}feed.xml`); if (!lang) await page.goto('/ashore/en/', INSIDE);
  }
});

const tab = (page: Page, name: string) => page.getByRole('tab', { name });
test('唱片：选中的抽到最前面，黑胶露出一半；原来的地方空着', async ({ page }) => {
  await page.goto('/ashore/record-shop/'); await expect(page.getByRole('tab')).toHaveCount(0);                              // nothing in the crates yet, so no tabs
  for (const i of [0, 1]) {
    await picks(page).nth(i).click(); await page.waitForTimeout(500); const [sleeve, disc] = [(await shown(page).locator('.cover').boundingBox())!, (await shown(page).locator('.disc').boundingBox())!];
    const out = (disc.x + disc.width - (sleeve.x + sleeve.width)) / disc.width; expect(out).toBeGreaterThan(0.4); expect(out).toBeLessThan(0.6);
    expect(await shown(page).locator('.cover').evaluate((e) => { const b = e.getBoundingClientRect(), top = document.elementFromPoint(b.right - 12, b.top + b.height / 2); return e.contains(top); })).toBe(true);
    await expect(nowPicked(page).locator('.cover')).toHaveCSS('opacity', '0'); await expect(page.locator('[data-pick]:not([aria-current]) .cover').first()).toHaveCSS('opacity', '1');
  }
});
test('唱片箱：翻标签看没上墙的，每张都抽得出来；从墙上往后按，箱子自己打开', async ({ page }) => {
  await page.goto(`${STRESS}/ashore/record-shop/`); await expect(page.locator('[data-pick]:visible')).toHaveCount(3); await tab(page, '唱片箱里').click(); await expect(page.locator('[data-pick]:visible')).toHaveCount(17); await expect(shown(page)).toHaveAttribute('data-work', 'koibito-e');
  for (const i of [0, 8, 16]) { const p = page.locator('[data-pick]:visible').nth(i); await p.click(); await expect(shown(page)).toHaveAttribute('data-work', (await p.getAttribute('data-pick'))!); await expect(shown(page).locator('.cover')).toBeVisible(); }
  await tab(page, '唱片箱里').focus(); await page.keyboard.press('ArrowLeft'); await expect(tab(page, '摆在外面的')).toBeFocused(); await expect(page.locator('[data-pick]:visible')).toHaveCount(3);
  await picks(page).nth(2).focus(); await page.keyboard.press('ArrowRight'); await expect(picks(page).nth(3)).toBeFocused(); await expect(tab(page, '唱片箱里')).toHaveAttribute('aria-selected', 'true');
  await page.goto(`${STRESS}/ashore/en/record-shop/#spare-9`); await expect(tab(page, 'In the crates')).toHaveAttribute('aria-selected', 'true');
});
for (const [width, height] of [[1280, 720], [390, 844]] as const) test(`唱片：内页放得下整段说明，唱片堆不压住它，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height });
  for (const [at, ids] of [['/ashore', site.works.filter((w) => w.room === 'record-shop').map((w) => w.id)], [`${STRESS}/ashore`, ['spare-1', 'spare-2', 'spare-3', 'spare-4']]] as const) for (const lang of ['', 'en/']) for (const id of ids) {
    await page.goto('about:blank'); await page.goto(`${at}/${lang}record-shop/#${id}`); await expect(shown(page)).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0);
    const sheet = shown(page).locator('.sheet'); expect(await sheet.evaluate((e) => e.scrollHeight - e.clientHeight), id).toBeLessThanOrEqual(1);
    const boxes = (await Promise.all([page.locator('.picker'), sheet, shown(page).locator('.sleeve'), page.locator('.ways')].map((l) => l.boundingBox()))).map((b) => b!);
    for (let i = 0; i < 4; i++) for (let k = i + 1; k < 4; k++) { const [a, b] = [boxes[i]!, boxes[k]!]; expect(a.x + a.width <= b.x + 1 || b.x + b.width <= a.x + 1 || a.y + a.height <= b.y + 1 || b.y + b.height <= a.y + 1, `${lang}${id} ${i}-${k}`).toBe(true); }
  }
});
test.describe('减少动态效果', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce' } });
  test('唱片：黑胶直接在外面', async ({ page }) => { await page.goto('/ashore/record-shop/'); await picks(page).nth(1).click(); await expect(shown(page).locator('.disc')).toHaveCSS('animation-name', 'none'); });
});

const sub = (page: Page, which: 'first' | 'second') => shown(page).locator(`[data-now] .${which}`), nextLine = (page: Page) => shown(page).locator('[data-next]');
const film = site.works.filter((w) => w.room === 'screening-room'), said = film.map((w) => w.about!);
test('电影：字幕一次一句，中英两行，页面的语言在上；点银幕、空格、回车都放下一句，放完从头放', async ({ page }) => {
  const [a] = said; await page.goto('/ashore/en/screening-room/'); await expect(sub(page, 'first')).toHaveText(a![0]!.en); await expect(sub(page, 'second')).toHaveText(a![0]!.zh);
  await page.goto('/ashore/screening-room/'); await expect(sub(page, 'first')).toHaveText(a![0]!.zh); await expect(sub(page, 'second')).toHaveText(a![0]!.en); await expect(sub(page, 'second')).toHaveAttribute('lang', 'en');
  const go = [() => shown(page).locator('h2').click(), async () => { await nextLine(page).focus(); await page.keyboard.press('Space'); }, () => page.keyboard.press('Enter')];
  for (let i = 1; i < a!.length; i++) { await go[(i - 1) % 3]!(); await expect(sub(page, 'first')).toHaveText(a![i]!.zh); }
  await expect(nextLine(page)).toHaveText('从头放'); await nextLine(page).click(); await expect(sub(page, 'first')).toHaveText(a![0]!.zh); await expect(nextLine(page)).toHaveText('下一句');
});
test('电影：放到一半换一部，从第一句开始；票根跟着改', async ({ page }) => {
  await page.goto('/ashore/screening-room/'); const ticket = page.locator('.ticket'); await expect(ticket).toHaveCount(film.length); await expect(ticket.nth(0)).toContainText('正在放'); await expect(ticket.nth(1)).toContainText('下一场');
  await nextLine(page).click(); await picks(page).nth(1).click(); await expect(sub(page, 'first')).toHaveText(said[1]![0]!.zh); await expect(ticket.nth(1)).toContainText('正在放'); await expect(ticket.nth(0)).not.toContainText(/正在放|下一场/);
  await picks(page).nth(0).click(); await expect(sub(page, 'first')).toHaveText(said[0]![0]!.zh);
  await page.goto(`${STRESS}/ashore/screening-room/`); await expect(ticket).toHaveCount(film.length + 3); await expect(page.getByText('下一场')).toHaveCount(1);
});
test('电影：“全文”点开是每一句', async ({ page }) => {
  await page.goto('/ashore/screening-room/'); const lines = shown(page).locator('.script li'); await expect(lines.first()).toBeHidden(); await shown(page).getByText('全文').click(); await expect(lines).toHaveCount(said[0]!.length); await expect(lines.first()).toBeVisible();
});
for (const how of [{ javaScriptEnabled: false }, { contextOptions: { reducedMotion: 'reduce' as const } }]) test.describe(`电影，${Object.keys(how)[0]}`, () => {
  test.use(how);
  test('全文直接摊开，没有“下一句”', async ({ page }) => { await page.goto('/ashore/screening-room/'); await expect(shown(page).first().locator('.script li').last()).toBeVisible(); await expect(page.locator('[data-next]:visible')).toHaveCount(0); });
});
test('电影：最长的片名和每一句字幕在 390 宽都放得下', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const lang of ['', 'en/']) for (const [at, id, n] of [['/ashore', film[0]!.id, said[0]!.length], ['/ashore', film[1]!.id, said[1]!.length], [`${STRESS}/ashore`, 'film-1', said[0]!.length]] as const) {
    await page.goto('about:blank'); await page.goto(`${at}/${lang}screening-room/#${id}`); await expect(shown(page)).toHaveAttribute('data-work', id);
    for (let i = 0; i < n; i++) { expect(await wide(page), id).toBeLessThanOrEqual(0); expect(await shown(page).locator('[data-screen]').evaluate((e) => e.scrollHeight - e.clientHeight), `${id} ${i}`).toBeLessThanOrEqual(1); if (i < n - 1) await nextLine(page).click(); }
  }
});

test('书：点书脊，书摊开，右页是借书卡；左右键一本一本换', async ({ page }) => {
  const books = site.works.filter((w) => w.room === 'bookshop'); await page.goto('/ashore/bookshop/');
  const spine = page.locator('.spine'), up = (i: number) => spine.nth(i).evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).f + parseFloat(getComputedStyle(e).translate.split(' ')[1] ?? '0'));
  await picks(page).nth(1).click(); await expect(title(page)).toHaveText(books[1]!.title.zh); await expect.poll(() => up(1)).toBeLessThan(-8); await expect.poll(() => up(0)).toBe(0);
  const card = shown(page).getByRole('table', { name: '借书卡' }), { facts, about, mine } = books[1]!; await expect(card.getByRole('row')).toHaveCount(facts!.length + (about ? 1 : 0) + (mine ? 1 : 0)); await expect(card.getByRole('rowheader', { name: '讲什么' })).toBeVisible();
  const [l, r] = [(await shown(page).locator('.left').boundingBox())!, (await shown(page).locator('.right').boundingBox())!]; expect(r.x).toBeGreaterThanOrEqual(l.x + l.width - 1); expect(r.y).toBe(l.y);
  await page.keyboard.press('ArrowLeft'); await expect(title(page)).toHaveText(books[0]!.title.zh);
});
/** Twenty things in a room, the longest name and the oddest covers among them: all can be picked, and nothing sticks out. */
const crowded = (room: string, prefix: string) => { for (const width of [390, 1280]) test(`${room}：二十件都点得到，长名字、扁的高的封面都放得下，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const lang of ['', 'en/']) {
    await page.goto(`${STRESS}/ashore/${lang}${room}/`); await expect(picks(page)).toHaveCount(20); expect(await wide(page)).toBeLessThanOrEqual(0);
    for (const i of [19, 8, 0]) { const p = picks(page).nth(i), id = (await p.getAttribute('data-pick'))!; await p.click(); await expect(shown(page), id).toHaveAttribute('data-work', id); }
    for (const n of [1, 2, 3, 4]) {
      await page.goto('about:blank'); await page.goto(`${STRESS}/ashore/${lang}${room}/#${prefix}-${n}`); await expect(shown(page)).toHaveAttribute('data-work', `${prefix}-${n}`); expect(await wide(page), `${lang}${n}`).toBeLessThanOrEqual(0);
      const out = await shown(page).evaluate((w) => { const b = w.getBoundingClientRect(); return [...w.querySelectorAll('h2, p, li, td, th, img, .cover')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < b.left - 2 || r.right > b.right + 2); }).map((e) => e.outerHTML.slice(0, 80)); }); expect(out, `${lang}${n}`).toEqual([]);
      const cover = shown(page).locator('img.cover'), ratio = { 3: 2, 4: 1 / 3 }[n];
      if (ratio) await expect.poll(() => cover.evaluate((e: HTMLImageElement) => { const s = getComputedStyle(e); return e.naturalWidth && (s.objectFit === 'contain' || Math.abs(e.clientWidth / e.clientHeight - e.naturalWidth / e.naturalHeight) < 0.02); })).toBe(true);
    }
  }
}); };
crowded('bookshop', 'book');
test('项目：夹子上换一张，蓝图跟着换；三段并排，链接在图名栏里', async ({ page }) => {
  const plans = site.works.filter((w) => w.room === 'workshop'); await page.goto('/ashore/workshop/');
  for (const [i, w] of plans.entries()) {
    await picks(page).nth(i).click(); await expect(title(page)).toHaveText(w.title.zh); await expect(shown(page).locator('.block').getByRole('link')).toHaveCount(w.links.length);
    const ys = await shown(page).locator('h3').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top))); expect(ys.length).toBeGreaterThan(0); expect(new Set(ys).size).toBe(1);
  }
});
crowded('workshop', 'project');

crowded('contemplation', 'paper');
test('论文：点墙上的论文看摘要，“读全文”到那篇文章', async ({ page }) => {
  const hung = site.works.filter((w) => w.room === 'contemplation'); await page.goto('/ashore/contemplation/'); await picks(page).nth(1).click(); await expect(title(page)).toHaveText(hung[1]!.title.zh); await expect(shown(page).locator('.abstract')).toContainText(hung[1]!.abstract!.zh.slice(0, 20));
  await shown(page).getByRole('link', { name: '读全文' }).click(); await expect(page).toHaveURL(new RegExp(`/writing/${hung[1]!.id}/$`));
});
test('论文：相关的随笔列在下面，点得进去', async ({ page }) => {
  await page.goto('/ashore/contemplation/'); const notes = page.locator('.ways section a'); await expect(notes).toHaveCount(rooms(site).find((r) => r.place.id === 'contemplation')!.related.length); const first = await notes.first().innerText(); await notes.first().click(); await expect(page.locator('h1')).toHaveText(first);
});

crowded('anime-room', 'anime');
test('动漫：名字再长，带子也不出架子', async ({ page }) => {
  await page.goto(`${STRESS}/ashore/anime-room/`); const edge = await page.locator('.picker').evaluate((e) => e.getBoundingClientRect().right); for (const r of await page.locator('.tape').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().right))) expect(r).toBeLessThanOrEqual(edge);
});
test('动漫：换一盘带子，电视上换片名和简介；带子伸出来一截', async ({ page }) => {
  const shows = site.works.filter((w) => w.room === 'anime-room'), x = (i: number) => picks(page).nth(i).locator('.tape').evaluate((e) => parseFloat(getComputedStyle(e).translate) || 0); await page.goto('/ashore/anime-room/'); const before = await x(1);
  await picks(page).nth(1).click(); await expect(title(page)).toHaveText(shows[1]!.title.zh); await expect(shown(page).locator('.synopsis .said')).toContainText(shows[1]!.about![0]!.zh); await expect.poll(() => x(1)).toBeGreaterThan(before + 10);
  const [tv, doll] = [(await shown(page).locator('.tv').boundingBox())!, (await page.locator('.doll').boundingBox())!]; expect(doll.x + doll.width).toBeLessThanOrEqual(tv.x);
});
test('动漫：小鸟写着是谁，点过去是 Rewrite', async ({ page }) => { await page.goto('/ashore/anime-room/'); await page.locator('.doll a').click(); await expect(page).toHaveURL(/arcade\/#rewrite$/); await expect(title(page)).toHaveText('Rewrite'); });

const games = [...site.works.filter((w) => w.room === 'arcade' && w.wall === 'novels'), ...site.works.filter((w) => w.room === 'arcade' && w.wall !== 'novels')], heard = (i: number) => games[i]!.about!;
const hash = (page: Page) => new URL(page.url()).hash, line = (page: Page) => shown(page).locator('[data-now] .first');
test('游戏：上下键只移光标，网址不变；回车打开，刷新还在；Esc 回来，焦点还在那一行', async ({ page }) => {
  await page.goto('/ashore/arcade/'); await expect(picks(page).first()).toBeVisible(); await expect(shown(page)).toHaveCount(0);
  await page.keyboard.press('ArrowDown'); await expect(picks(page).nth(1)).toBeFocused(); await page.keyboard.press('ArrowDown'); await page.keyboard.press('ArrowUp'); await expect(picks(page).nth(1)).toBeFocused(); await expect(nowPicked(page)).toHaveAttribute('data-pick', games[1]!.id); expect(hash(page)).toBe(''); await expect(shown(page)).toHaveCount(0);
  await page.keyboard.press('Enter'); await expect(title(page)).toHaveText(games[1]!.title.zh); await expect(title(page)).toBeFocused(); await expect(picks(page).first()).toBeHidden(); expect(hash(page)).toBe(`#${games[1]!.id}`); await expect(line(page)).toHaveText(heard(1)[0]!.zh);
  await page.reload(); await expect(title(page)).toHaveText(games[1]!.title.zh);
  await page.keyboard.press('Escape'); await expect(shown(page)).toHaveCount(0); await expect(picks(page).nth(1)).toBeFocused(); expect(hash(page)).toBe(''); await page.keyboard.press('Escape'); await expect(picks(page).nth(1)).toBeFocused();
});
test('游戏：点一下就打开；“选别的”回去；换语言跟着开着的那个走', async ({ page }) => {
  await page.goto('/ashore/arcade/'); await picks(page).nth(3).click(); await expect(title(page)).toHaveText(games[3]!.title.zh); await expect(page.locator('[data-other]').first()).toHaveJSProperty('hash', `#${games[3]!.id}`);
  await page.getByRole('button', { name: '选别的' }).click(); await expect(picks(page).nth(3)).toBeFocused(); expect(hash(page)).toBe(''); await expect(page.locator('[data-other]').first()).toHaveJSProperty('hash', '');
});
test('游戏：后退回到选关，前进又打开；用 Esc 回来的，再后退就离开', async ({ page }) => {
  const at = (id: string) => expect.poll(() => hash(page)).toBe(id); await page.goto('/ashore/'); await page.goto('/ashore/arcade/');
  await picks(page).nth(2).click(); await expect(title(page)).toHaveText(games[2]!.title.zh); await page.goBack(); await expect(shown(page)).toHaveCount(0); await expect(picks(page).nth(2)).toBeFocused(); await at('');
  await page.goForward(); await expect(title(page)).toHaveText(games[2]!.title.zh); await at(`#${games[2]!.id}`);
  await page.keyboard.press('Escape'); await page.keyboard.press('Escape'); await expect(shown(page)).toHaveCount(0); await at(''); await expect(picks(page).nth(2)).toBeFocused();
  await page.goBack(); await expect(page).toHaveURL(/\/ashore\/$/);
});
test('游戏：从链接直接进来的，Esc 到选关，后退回到来的地方；先跳到正文再打开，后退也回到选关', async ({ page }) => {
  await page.goto('/ashore/'); await page.goto('/ashore/arcade/#rewrite'); await page.keyboard.press('Escape'); await expect(picks(page).first()).toBeVisible(); expect(hash(page)).toBe(''); await page.goBack(); await expect(page).toHaveURL(/\/ashore\/$/);
  for (const h of ['#main', '#no-such']) { await page.goto('/ashore/'); await page.goto(`/ashore/arcade/${h}`); await expect(page.locator('[data-other]').first()).toHaveJSProperty('hash', ''); await picks(page).nth(1).click(); await expect(title(page)).toHaveText(games[1]!.title.zh); await page.goBack(); await expect(shown(page)).toHaveCount(0); await expect(picks(page).nth(1)).toBeVisible(); }
});
test('游戏：带编号的链接直接看到那个游戏；编号写错停在选关，没有报错', async ({ page }) => {
  const bad: string[] = []; page.on('pageerror', (e) => bad.push(e.message));
  await page.goto('/ashore/arcade/#rewrite'); await expect(shown(page)).toHaveAttribute('data-work', 'rewrite'); await expect(picks(page).first()).toBeHidden();
  for (const h of ['no-such', '%E0%A4%A']) { await page.goto('/ashore/'); await page.goto(`/ashore/arcade/#${h}`); await expect(picks(page).first()).toBeVisible(); await expect(shown(page)).toHaveCount(0); }
  expect(bad).toEqual([]);
});
test('游戏：“讲什么”一句一句出，点框、空格、回车都行；“全文”点开是每一句；再打开从第一句开始', async ({ page }) => {
  await page.goto('/ashore/arcade/'); await page.keyboard.press('Enter'); const said_ = heard(0); await expect(line(page)).toHaveText(said_[0]!.zh); await expect(shown(page).locator('[data-now] .second')).toHaveCount(0);
  const go = [() => page.keyboard.press('Enter'), () => page.keyboard.press('Space'), () => shown(page).locator('[data-screen]').click({ position: { x: 60, y: 60 } })];
  for (let i = 1; i < said_.length; i++) { await go[(i - 1) % 3]!(); await expect(line(page)).toHaveText(said_[i]!.zh); }
  const all = shown(page).locator('.script li'); await expect(all.first()).toBeHidden(); await shown(page).getByText('全文', { exact: true }).click(); await expect(all).toHaveCount(said_.length); await expect(all.first()).toBeVisible();
  await page.keyboard.press('Escape'); await page.keyboard.press('Enter'); await expect(line(page)).toHaveText(said_[0]!.zh);
});
for (const width of [390, 1280]) for (const js of [true, false]) test.describe(`${width} 宽${js ? '' : '，没有 JavaScript'}`, () => {
  test.use({ javaScriptEnabled: js, viewport: { width, height: 844 } });
  test('游戏：“全文”不压着正在说的话', async ({ page }) => {
    for (const lang of ['', 'en/']) for (const g of games) {
      await page.goto(`/ashore/${lang}arcade/#${g.id}`, INSIDE); const game = page.locator(`[data-work="${g.id}"]`);
      const hits = await game.evaluate((el) => {
        const s = el.querySelector('.script summary')!.getBoundingClientRect(), out: string[] = [];
        for (const t of el.querySelectorAll('.now, .script li')) { const r = document.createRange(); r.selectNodeContents(t); for (const b of r.getClientRects()) if (b.width > 0 && b.left < s.right && b.right > s.left && b.top < s.bottom && b.bottom > s.top) out.push(t.textContent!); }
        return s.width ? out : ['没有“全文”'];
      });
      expect(hits, `${lang}${g.id}`).toEqual([]);
    }
  });
});
for (const how of [{ javaScriptEnabled: false }, { contextOptions: { reducedMotion: 'reduce' as const } }]) test.describe(`游戏，${Object.keys(how)[0]}`, () => {
  test.use(how);
  test('每一句都摊开，没有按了没用的按钮', async ({ page }) => { await page.goto('/ashore/arcade/#rewrite'); await expect(page.locator('#rewrite .script li').last()).toBeVisible(); await expect(page.locator('[data-next]:visible')).toHaveCount(0); if ('javaScriptEnabled' in how) { await expect(page.locator('[data-back]:visible')).toHaveCount(0); await expect(picks(page).first()).toBeVisible(); await expect(shown(page)).toHaveCount(games.length); } });
});
for (const width of [390, 1280]) test(`游戏：二十个、长名字、扁的高的封面、最长的一句都放得下，${width} 宽`, async ({ page }) => {
  await page.setViewportSize({ width, height: 800 });
  for (const lang of ['', 'en/']) {
    await page.goto(`${STRESS}/ashore/${lang}arcade/`); await expect(picks(page)).toHaveCount(20); expect(await wide(page)).toBeLessThanOrEqual(0);
    for (const i of [19, 8, 0]) { const p = picks(page).nth(i), id = (await p.getAttribute('data-pick'))!; await p.click(); await expect(shown(page), id).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0); await page.keyboard.press('Escape'); }
    for (const id of ['novel-1', 'novel-2', 'novel-3', 'play-4', ...games.map((w) => w.id)]) {
      await page.goto('about:blank'); await page.goto(`${STRESS}/ashore/${lang}arcade/#${id}`); await expect(shown(page)).toHaveAttribute('data-work', id); expect(await wide(page), id).toBeLessThanOrEqual(0); const n = await shown(page).locator('.script li').count(); if (!n) { await expect(shown(page).locator('.box')).toHaveCount(0); continue; } const tall = async () => (await shown(page).locator('[data-screen]').boundingBox())!.height, h = await tall();
      for (let i = 1; i < n; i++) { await nextLine(page).click(); expect(await tall(), `${lang}${id} ${i}`).toBe(h); }      // the frame keeps still
    }
  }
});

test('按“跳到正文”不会换掉正在看的那一件', async ({ page }) => {
  await page.goto('/ashore/record-shop/#the-unattended'); await page.locator('.skip').focus(); await page.keyboard.press('Enter'); await expect(page).toHaveURL(/#main$/); await expect(shown(page)).toHaveAttribute('data-work', 'the-unattended');
});
const written = articles(site), papers = written.filter((o) => o.kind === 'paper').length, rows = (page: Page) => page.locator('[data-kind-of]:visible'), kinds = (page: Page) => page.locator('[data-kinds] a');
test('列表：每一行都打得开；只看一类，刷新后还是那一类', async ({ page }) => {
  await page.goto('/ashore/writing/'); await expect(rows(page)).toHaveCount(written.length); expect(await rows(page).locator('a').evaluateAll((l) => l.map((a) => (a as HTMLAnchorElement).pathname))).toEqual(written.map((o) => `/ashore/writing/${o.id}/`));
  for (const o of written) expect((await page.request.get(`/ashore/writing/${o.id}/`)).status(), o.id).toBe(200);
  await expect(kinds(page)).toHaveText(['全部', '随笔', '论文']); await expect(kinds(page).first()).toHaveAttribute('aria-current', 'true');
  await kinds(page).filter({ hasText: '论文' }).click(); await expect(rows(page)).toHaveCount(papers); await expect(page).toHaveURL(/#paper$/); await expect(page.locator('[data-kinds] [aria-current]')).toHaveText('论文');
  await page.reload(); await expect(rows(page)).toHaveCount(papers); await page.getByRole('link', { name: 'English' }).click(); await expect(page).toHaveURL(/\/en\/writing\/#paper$/); await expect(rows(page)).toHaveCount(papers);
  await kinds(page).filter({ hasText: 'All' }).click(); await expect(rows(page)).toHaveCount(written.length); expect(new URL(page.url()).hash).toBe('');
});
test('文章页：上一篇、下一篇和列表的次序一致，两头没有', async ({ page }) => {
  await page.goto(`/ashore/writing/${written[0]!.id}/`); await expect(page.locator('[rel=prev]')).toHaveCount(0);
  for (const o of written) { await expect(page).toHaveURL(new RegExp(`/writing/${o.id}/$`)); await expect(page.locator('h1')).toHaveText(o.title.zh); if (o !== written.at(-1)) await page.locator('[rel=next]').click(); }
  await expect(page.locator('[rel=next]')).toHaveCount(0); await page.locator('[rel=prev]').click(); await expect(page).toHaveURL(new RegExp(`/writing/${written.at(-2)!.id}/$`));
});
test('只有英文的论文，中文网址也有，注明只有英文，正文标着 lang="en"', async ({ page }) => {
  await page.goto('/ashore/writing/self-control/'); await expect(page.getByText('这一篇只有英文。')).toBeVisible(); await expect(page.locator('.text')).toHaveAttribute('lang', 'en'); await expect(page.locator('.text h2').first()).toBeVisible(); await expect(page.locator('.text em').first()).toBeVisible();
  await page.goto('/ashore/en/writing/self-control/'); await expect(page.getByText('This one is only in English.')).toHaveCount(0);
});
test('一行不超过 38 个汉字或 75 个英文字母', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  const longest = () => page.locator('.text p').evaluateAll((ps) => Math.max(...ps.map((p) => {
    const cjk = p.matches(':lang(zh)'), lines = new Map<number, number>(), walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), r = document.createRange();
    for (let n = walk.nextNode(); n; n = walk.nextNode()) for (let i = 0; i < n.textContent!.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const y = Math.round(r.getBoundingClientRect().bottom / 8); lines.set(y, (lines.get(y) ?? 0) + (cjk && /[ -~]/.test(n.textContent![i]!) ? 0.5 : 1)); }
    return Math.max(...lines.values());
  })));
  await page.goto('/ashore/writing/loop/'); expect(await longest()).toBeLessThanOrEqual(38);
  for (const url of ['/ashore/writing/self-control/', '/ashore/en/writing/failure-of-the-form/']) { await page.goto(url); const n = await longest(); expect(n).toBeLessThanOrEqual(75); expect(n).toBeGreaterThan(55); }
  await page.goto('/ashore/about/'); expect(await longest()).toBeLessThanOrEqual(38);
});
test('相关：循环播放 → 唱片；那几个头 → 那个项目；小鸟那篇 → 她；最近在做的事 → 没有这一行', async ({ page }) => {
  for (const [id, to, there] of [['loop', /\/ashore\/record-shop\/$/, 'h1'], ['heads', /workshop\/#induction-heads$/, '#induction-heads'], ['kotori', /anime-room\/#kotori$/, '#kotori']] as const) { await page.goto(`/ashore/writing/${id}/`); await page.locator('[data-concerns] a').click(); await expect(page).toHaveURL(to); await expect(page.locator(there)).toBeInViewport(); }
  await page.goto('/ashore/writing/lately/'); await expect(page.locator('[data-concerns]')).toHaveCount(0);
});
test('三篇试写的文章：两种语言、一种语言、图片都显示', async ({ page }) => {
  await page.goto(`${STRESS}/ashore/writing/`); await expect(kinds(page)).toHaveText(['全部', '随笔', '论文', '长文']); await kinds(page).last().click(); await expect(rows(page)).toHaveCount(3);
  const loaded = async (at: string) => { await page.locator(at).scrollIntoViewIfNeeded(); await expect.poll(() => page.locator(at).evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(0); };
  await page.goto(`${STRESS}/ashore/writing/both/`); await expect(page.locator('h1')).toHaveText('两种语言'); await expect(page.locator('.text h2')).toHaveText('小标题'); await expect(page.getByText('<b>不是粗体</b>')).toBeVisible(); await loaded('.text img');
  await page.goto(`${STRESS}/ashore/en/writing/both/`); await expect(page.locator('.text')).toHaveText(/The first paragraph/);
  await page.goto(`${STRESS}/ashore/en/writing/only-zh/`); await expect(page.getByText('This one is only in Chinese.')).toBeVisible(); await expect(page.locator('.text')).toHaveAttribute('lang', 'zh-CN'); await loaded('.letter > img');
  await page.goto(`${STRESS}/ashore/writing/only-en/`); await expect(page.getByText('这一篇只有英文。')).toBeVisible();
});
test('关于：去岛上是游戏的标题页，语言跟着；四件东西通到它们的作品', async ({ page }) => {
  await page.goto('/ashore/about/'); await expect(page.locator('.kept li')).toHaveCount(site.items.length); await page.locator('.kept a').first().click(); await expect(page.locator('[data-work]:visible')).toHaveCount(1); await page.goBack(); await page.locator('[data-site] a').click(); await expect(page).toHaveURL(/5191\/\?lang=zh$/);
});
test.describe('文章，没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('列表一篇不少，没有按了没用的按钮', async ({ page }) => { await page.goto('/ashore/writing/'); await expect(rows(page)).toHaveCount(written.length); await expect(kinds(page).first()).toBeHidden(); });
});
for (const lang of ['', 'en/']) test(`320 到 1920 都不横向溢出（${lang || '中文'}）`, async ({ page }) => {
  test.setTimeout(40_000);
  for (const p of ['', ...ROOMS.map((r) => `${r}/`), 'writing/', 'writing/self-control/', 'writing/loop/', 'about/']) { await page.goto(`/ashore/${lang}${p}`, INSIDE); for (const width of [320, 390, 768, 1280, 1920]) { await page.setViewportSize({ width, height: 900 }); expect(await wide(page), `${p} ${width}`).toBeLessThanOrEqual(0); } }
});
for (const [room, n] of Object.entries(COUNTS)) if (n) test(`脚本没下载下来：${room} 的作品照样一件不少`, async ({ page }) => {
  await page.route('**/*.js', (r) => r.abort()); await page.goto(`/ashore/${room}/`); await expect(page.locator('html')).not.toHaveClass(/js/); await expect(shown(page)).toHaveCount(n);
});
test('电影：连着快点也一句一句往下；别处选中了字，按钮照样管用', async ({ page }) => {
  await page.goto('/ashore/screening-room/'); await sub(page, 'first').click({ clickCount: 3 }); await expect(sub(page, 'first')).toHaveText(said[0]![3 % said[0]!.length]!.zh);
  await page.evaluate(() => getSelection()!.selectAllChildren(document.querySelector('h1')!)); await nextLine(page).focus(); await page.keyboard.press('Enter'); await expect(sub(page, 'first')).toHaveText(said[0]![4 % said[0]!.length]!.zh);
});
for (const [room, id] of [['anime-room', 'anime-17'], ['bookshop', 'book-16'], ['record-shop', 'spare-17']] as const) test(`带编号的链接：左边那一列也滚到选中的那件，页面不动（${room}）`, async ({ page }) => {
  await page.goto(`${STRESS}/ashore/${room}/#${id}`); const seen = () => page.evaluate(() => { const box = document.querySelector('[data-picker]')!.getBoundingClientRect(), a = document.querySelector('[data-picker] [aria-current]')!.getBoundingClientRect(); return a.top >= box.top - 1 && a.bottom <= box.bottom + 1; });
  await expect(page.locator('[data-picker] [aria-current]')).toHaveAttribute('data-pick', id); await expect.poll(seen).toBe(true); expect(await page.evaluate(() => scrollY)).toBe(0);
});
