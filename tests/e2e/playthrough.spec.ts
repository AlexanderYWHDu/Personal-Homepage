import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { workTitle } from '../../src/ui/names.ts';
import { preload, settle } from './steps.ts';

type Lang = 'zh' | 'en';
type Side = 'north' | 'east' | 'south' | 'west';
const c = validate(readContentDir('content')).content!;
/** A thing to look at: which way to face, what it is called, and the way through its talk as the nodes it goes to, then 'key', 'enter', 'page' or 'end'. */
type Stop = [Side, string, string[]];
/** Everything hanging on a wall. A work with no way of its own here is looked at and put back. */
const all = (room: string, side: Side, ways: Record<string, string[]>, wall = 'west'): Stop[] => c.works.filter((w) => w.room === room && w.wall === wall && w.featured).map((w) => [side, `work:${w.id}`, ways[w.id] ?? ['end']]);

/** Every room in the order it is visited. */
const GROUND: Record<string, Stop[]> = {
  'screening-room': [...all('screening-room', 'west', { terrorizers: ['real', 'end'], 'yi-yi': ['head', 'end'] }), ['east', 'can', ['end']], ['north', 'keeper', ['can', 'who', 'open', 'key']]],
  bookshop: [...all('bookshop', 'west', { 'the-trial': ['charge', 'end'], 'vipers-tangle': ['knot', 'end'], 'crime-and-punishment': ['later', 'end'], tractatus: ['first', 'last', 'key'] }), ['north', 'keeper', ['four', 'whose', 'end']]],
  'record-shop': [...all('record-shop', 'west', { 'koibito-e': ['towhom', 'end'] }), ['north', 'keeper', ['rattle', 'open', 'key']]],
  workshop: [...all('workshop', 'west', { 'learning-ros2': ['how', 'state', 'end'], bsi: ['how', 'end'], 'induction-heads': ['state', 'end'] }), ['north', 'sheet', ['end']], ['east', 'ros-car', ['end']], ['north', 'keeper', ['sheet', 'under', 'key']]],
};
const UPSTAIRS = ['record-shop-key', 'bookshop-key', 'screening-room-key', 'workshop-key'];
const BELOW: Record<string, Stop[]> = {
  arcade: [...all('arcade', 'west', {}, 'novels'), ...all('arcade', 'east', {}, 'games'), ['north', 'keeper', ['stuck', 'press', 'key']]],
  contemplation: [...all('contemplation', 'west', { 'failure-of-the-form': ['abstract', 'end'], 'self-control': ['abstract', 'end'] }), ['north', 'unasked', ['open', 'key']]],
  'anime-room': [...all('anime-room', 'west', { 'tatami-galaxy': ['again', 'end'], 'patlabor-2': ['war', 'end'], 'sonny-boy': ['home', 'end'] }), ['north', 'kotori', ['under', 'key']]],
  'composition-room': [['north', 'headphones', ['end']], ['north', 'midi', ['scale', 'under', 'key']]],
};

test('走的路线覆盖八间房的全部重点藏品', () => {                                        // a new room, or a new wall, has to be added above
  const met = [...Object.values(GROUND), ...Object.values(BELOW)].flat().map(([, talk]) => talk).filter((t) => t.startsWith('work:')).map((t) => t.slice(5));
  expect(met.sort()).toEqual(c.works.filter((w) => w.featured).map((w) => w.id).sort());
});

/** Someone who reads everything to the end and answers as they're told to. */
function visitor(page: Page, lang: Lang) {
  const errors: string[] = [], ui = (key: string) => c.ui[key]![lang], place = (id: string) => c.places.find((p) => p.id === id)!.name[lang];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  const near = (name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });

  /** Listens to a talk that has just started and answers along `route`. */
  const listen = async (talk: string, route: string[]) => {
    const choices = page.getByTestId('choices').getByRole('button'), next = page.getByTestId('choices').getByRole('button', { name: ui('next'), exact: true });
    let node = 'start';
    for (const step of route) {
      const nodes = c.talks[talk]!, here = nodes[node]!;                                // or whatever stands in for it by now
      const pick = [here, ...(here.instead ?? []).map((o) => nodes[o.go]!)].flatMap((n) => n.choices)
        .find((x) => (step === 'key' ? x.gives : step === 'enter' ? x.enter : step === 'page' ? x.page : step === 'end' ? x.end && !x.gives : x.go === step))!;
      await choices.first().waitFor();
      while (await next.isVisible()) await next.click();
      await settle(page);
      await page.getByTestId('choices').getByRole('button', { name: pick[lang], exact: true }).click();
      node = pick.go ?? 'start';
    }
  };
  const face = async (id: string, side: Side) => {
    const now = page.getByRole('heading', { level: 1 }).locator('small'), want = ui(`${id}.${side}`); await expect(now).not.toBeEmpty();
    while (await now.textContent() !== want) { const was = await now.textContent(); await page.getByTestId('turn-right').click(); await expect(now).not.toHaveText(was!); }
  };
  const visit = async (id: string, stops: Stop[]) => {
    await listen(`${id}:keeper`, ['end']);                                              // who speaks first when you walk in
    for (const [side, thing, route] of stops) {
      await face(id, side);
      const work = c.works.find((w) => `work:${w.id}` === thing), talk = work ? thing : `${id}:${thing}`;
      await near(work ? workTitle(work, lang) : thing === 'keeper' ? c.keepers.find((k) => k.place === id)!.name[lang] : ui(talk)).click();
      await listen(talk, route);
      if (!route.includes('key')) continue;
      await expect(page.getByTestId('key')).toContainText(c.keys.find((k) => k.place === id)!.name[lang]);
      await button(ui('putAway')).click();
      await listen(`${id}:lit`, ['end']);
    }
  };
  /** The map says these are lit, and the items are all there. */
  const allLit = async (rooms: string[], keys: number, things: number) => {
    for (const id of rooms) await expect(button(new RegExp(`${place(id)}.*${ui('lit')}`))).toBeVisible();
    await button(ui('items')).click();
    const items = page.getByTestId('items'), slots = items.getByTestId('key-slot');
    await expect(slots).toHaveCount(keys); await expect(slots.getByRole('button')).toHaveCount(keys);
    await expect(items.getByTestId('thing')).toHaveCount(things); await expect(items.locator('.hint')).toHaveCount(0);
  };
  return { errors, ui, place, button, near, listen, face, visit, allLit };
}

for (const lang of ['zh', 'en'] as const) {
  test(`从醒来到点亮地上四间房（${lang}）`, async ({ page }) => {
    test.setTimeout(100_000);
    const { errors, ui, place, button, listen, visit, allLit } = visitor(page, lang);
    await page.goto(`/?lang=${lang}`); await button(ui('wake')).click(); await listen('shore:intro', ['wake', 'end']);
    for (const [id, stops] of Object.entries(GROUND)) { await button(ui('map')).click(); await button(new RegExp(place(id))).click(); await visit(id, stops); }
    await button(ui('map')).click();
    await expect(button(new RegExp(`^${ui('bottles')}.*\\d`))).toBeVisible();                     // some have come ashore, unread
    await allLit(Object.keys(GROUND), 4, 1);
    await page.goto(`/?lang=${lang}`); await button(ui('resume')).click(); await allLit(Object.keys(GROUND), 4, 1);
    expect(errors).toEqual([]);
  });

  /** The lower deck in two halves, so that they can run side by side. */
  test(`从唱片店下去，点亮游戏厅和沉思阁（${lang}）`, async ({ page }) => {
    test.setTimeout(100_000);
    const { errors, ui, place, button, near, listen, face, visit } = visitor(page, lang);
    await preload(page, UPSTAIRS, ['workshop:ros-car']);
    await page.goto(`/?place=record-shop&lang=${lang}`); await near(ui('record-shop:hatch')).click(); await listen('record-shop:hatch', ['enter']); await visit('arcade', BELOW.arcade!);
    await face('arcade', 'south'); await near(ui('arcade:door')).click(); await listen('arcade:door', ['enter']); await listen('corridor:arrive', ['end']);
    await face('corridor', 'east'); await near(place('contemplation')).click(); await visit('contemplation', BELOW.contemplation!);
    await button(ui('map')).click(); for (const id of ['arcade', 'contemplation']) await expect(button(new RegExp(`${place(id)}.*${ui('lit')}`))).toBeVisible();
    expect(errors).toEqual([]);
  });
  test(`从走廊去动漫房和编曲间，八把钥匙都齐了（${lang}）`, async ({ page }) => {
    test.setTimeout(100_000);
    const { errors, ui, place, button, near, listen, face, visit, allLit } = visitor(page, lang), rooms = Object.keys(BELOW);
    await preload(page, [...UPSTAIRS, 'arcade-key', 'contemplation-key'], ['workshop:ros-car'], ['record-shop', 'arcade', 'corridor', 'contemplation']);
    await page.goto(`/?place=corridor&lang=${lang}`);
    for (const [id, side] of [['anime-room', 'west'], ['composition-room', 'east']] as const) {
      await face('corridor', side); await near(place(id)).click(); await visit(id, BELOW[id]!);
      await face(id, 'south'); await near(ui(`${id}:door`)).click(); await listen(`${id}:door`, ['enter']);
    }
    await listen('corridor:arrive', ['end']);
    await face('corridor', 'south'); await near(ui('corridor:aft')).click(); await expect(page.getByTestId('lines')).toContainText(c.talks['corridor:aft']!.open!.lines[0]![lang]); await listen('corridor:aft', ['end']);
    await button(ui('map')).click(); await expect(button(ui('floor.below'))).toHaveAttribute('aria-pressed', 'true'); await allLit(rooms, 8, 4);
    await page.goto(`/?lang=${lang}`); await button(ui('resume')).click(); await button(ui('floor.below')).click(); await allLit(rooms, 8, 4);
    expect(errors).toEqual([]);
  });

  test(`从动力室到最后一页，再回到书店、地图和岸边（${lang}）`, async ({ page }) => {
    test.setTimeout(100_000);
    const { errors, ui, button, near, listen, face } = visitor(page, lang), below = Object.keys(BELOW), upstairs = Object.keys(GROUND), h1 = page.getByRole('heading', { level: 1 });
    await preload(page, [...UPSTAIRS, ...below.map((r) => `${r}-key`)], ['workshop:ros-car', 'corridor:arrive', ...[...upstairs, ...below].map((r) => `${r}:keeper`)], ['shore', 'corridor', ...upstairs, ...below]);
    await page.goto(`/?place=corridor&lang=${lang}`);
    await face('corridor', 'south'); await near(ui('corridor:aft')).click(); await listen('corridor:aft', ['enter']); await expect(h1).toContainText(c.places.find((p) => p.id === 'aft')!.name[lang]);
    await listen('aft:keeper', ['end']); await face('aft', 'south'); await near(ui('aft:last')).click(); await listen('aft:last', ['shake', 'open', 'key']); await button(ui('putAway')).click();
    await page.getByTestId('choices').getByRole('button').first().waitFor(); while (await button(ui('next')).isVisible()) await button(ui('next')).click(); await settle(page); await page.getByTestId('choices').getByRole('button').first().click();
    await face('aft', 'north'); await near(ui('aft:door')).click(); await listen('aft:door', ['enter']);
    await face('corridor', 'north'); await page.getByTestId('near').locator('[data-talk="corridor:fore"]').click(); await listen('corridor:fore', ['enter']); await listen('fore:arrive', ['end']);
    for (const [side, thing] of [['north', 'helm'], ['north', 'ahead'], ['east', 'chart'], ['south', 'chair'], ['west', 'tube']] as const) { await face('fore', side); await near(ui(`fore:${thing}`)).click(); await listen(`fore:${thing}`, ['end']); }
    await face('fore', 'east'); await near(ui('fore:log')).click(); await listen('fore:log', ['fuel', 'more', 'forgot', 'torn', 'last', 'page']);
    const sheet = page.getByTestId('voyage'); await expect(sheet.getByText(c.me.name)).toHaveCSS('opacity', '1'); await button(ui('close')).click(); await page.getByTestId('choices').getByRole('button', { name: c.talks['fore:log']!.last!.choices.find((o) => o.go === 'after')![lang] }).click();
    await settle(page); while (await button(ui('next')).isVisible()) await button(ui('next')).click(); await settle(page); await page.getByTestId('choices').getByRole('button', { name: c.talks['fore:log']!.after!.choices.find((o) => o.end)![lang] }).click();
    const rest = c.bottles.find((b) => b.needs?.ended)!; await expect(page.getByTestId('toast')).toContainText(rest.title[lang]); await page.getByTestId('toast').getByRole('button').first().click(); await expect(page.getByTestId('bottle')).toContainText(rest.body[lang]!.split('\n')[0]!); await button(ui('close')).click();
    await button(ui('map')).click(); await expect(page.locator('.fix')).toBeVisible(); await button(ui('floor.ground')).click(); await expect(page.locator('.wake')).toHaveCount(3);
    await button(new RegExp(c.places.find((p) => p.id === 'bookshop')!.name[lang])).click(); await face('bookshop', 'north'); await near(ui('bookshop:ledger')).click(); await expect.poll(async () => { if (await button(ui('next')).isVisible()) await button(ui('next')).click(); return page.getByTestId('lines').textContent(); }).toContain(c.me.name); await listen('bookshop:ledger', ['end']);
    await button(ui('map')).click(); await button(c.places.find((p) => p.id === 'shore')!.name[lang]).click(); await near(ui('shore:sea')).click(); while (await button(ui('next')).isVisible()) await button(ui('next')).click(); await expect(page.getByTestId('lines')).toContainText(c.talks['shore:sea']!.moving!.lines[2]![lang]);
    expect(errors).toEqual([]);
  });
}

test('只用键盘从走廊走到最后一页，焦点一直看得见', async ({ page }) => {
  test.setTimeout(100_000);
  await preload(page, [...UPSTAIRS, ...Object.keys(BELOW).map((r) => `${r}-key`)], ['corridor:arrive'], ['corridor']); await page.goto('/?place=corridor&lang=zh'); await page.getByTestId('near').getByRole('button').first().waitFor();
  /** The name of whatever has the focus; nothing if it's lost or out of sight. */
  const focus = () => page.evaluate(() => { const e = document.activeElement as HTMLElement | null; return !e || e === document.body || !e.checkVisibility() ? '' : (e.innerText || e.getAttribute('aria-label') || e.tagName).replace(/\s+/g, ' ').trim(); });
  const press = async (name: string | RegExp) => { for (let i = 0; i < 50; i++) { const now = await focus(); if (typeof name === 'string' ? now === name : name.test(now)) { await page.keyboard.press('Enter'); return; } await page.keyboard.press('Tab'); } throw new Error(`按 Tab 走不到 ${name}`); };
  const title = page.getByRole('heading', { level: 1 }), kept = async () => { await expect.poll(focus).not.toBe(''); };
  const face = async (side: string) => { await page.waitForTimeout(200); await page.getByTestId('near').getByRole('button').first().waitFor(); await expect(title.locator('small')).not.toBeEmpty(); for (let i = 0; i < 4 && !(await title.textContent())!.includes(side); i++) { await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); } expect(await title.textContent()).toContain(side); };
  /** Hears the talk out with the space bar, then takes the choice whose words these are. */
  const answer = async (words: string) => {
    const choices = page.getByTestId('choices').getByRole('button'); await choices.first().waitFor();
    for (let i = 0; i < 9 && await page.getByRole('button', { name: '往下听' }).isVisible(); i++) { await page.keyboard.press('Space'); await page.waitForTimeout(60); }
    await settle(page); const at = (await choices.allInnerTexts()).findIndex((o) => o.includes(words)); expect(at, words).toBeGreaterThanOrEqual(0); await page.keyboard.press(String(at + 1)); await kept();
  };
  await page.keyboard.press('Tab'); await face('南 ·'); await press(/锁着的门|动力室/); await answer('进去'); await expect(title).toContainText('动力室'); await kept(); await answer('先看看别的');
  await face('南 ·'); await press('最后一瓶'); await answer('能打开吗'); await answer('收好钥匙'); await press('收好'); await kept(); await answer('先看看别的');
  await face('北 ·'); await press('门'); await answer('走廊'); await expect(title).toContainText('走廊'); await face('北 ·'); await press('船长室'); await answer('上去'); await expect(title).toContainText('船长室'); await answer('先看看别的');
  await face('东 ·'); await press('航海日志'); for (const w of ['往下翻', '再翻一页', '继续翻', '没有字的地方', '后面还有吗', '翻到最后一页']) await answer(w);
  await expect(page.getByTestId('voyage')).toBeVisible(); await kept(); await page.keyboard.press('Escape'); await expect(page.getByTestId('voyage')).toHaveCount(0); await kept(); await answer('合上日志'); await answer('写上目的地'); await answer('先空着'); await kept();
  await press(/接着写/); await expect(page.getByTestId('bottle')).toBeVisible(); await page.keyboard.press('Escape'); await expect(page.locator('dialog')).toHaveCount(0); await kept();
});
