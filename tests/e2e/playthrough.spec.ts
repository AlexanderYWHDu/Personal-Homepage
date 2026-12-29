import { expect, test, type Page } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { workTitle } from '../../src/ui/names.ts';
import { preload, settle } from './steps.ts';

type Lang = 'zh' | 'en';
type Side = 'north' | 'east' | 'south' | 'west';
const c = validate(readContentDir('content')).content!;
/** A thing to look at: which way to face, what it is called, and the way through its talk as the nodes it goes to, then 'key', 'enter' or 'end'. */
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
        .find((x) => (step === 'key' ? x.gives : step === 'enter' ? x.enter : step === 'end' ? x.end && !x.gives : x.go === step))!;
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
    test.setTimeout(60_000);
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
    test.setTimeout(60_000);
    const { errors, ui, place, button, near, listen, face, visit } = visitor(page, lang);
    await preload(page, UPSTAIRS, ['workshop:ros-car']);
    await page.goto(`/?place=record-shop&lang=${lang}`); await near(ui('record-shop:hatch')).click(); await listen('record-shop:hatch', ['enter']); await visit('arcade', BELOW.arcade!);
    await face('arcade', 'south'); await near(ui('arcade:door')).click(); await listen('arcade:door', ['enter']); await listen('corridor:arrive', ['end']);
    await face('corridor', 'east'); await near(place('contemplation')).click(); await visit('contemplation', BELOW.contemplation!);
    await button(ui('map')).click(); for (const id of ['arcade', 'contemplation']) await expect(button(new RegExp(`${place(id)}.*${ui('lit')}`))).toBeVisible();
    expect(errors).toEqual([]);
  });
  test(`从走廊去动漫房和编曲间，八把钥匙都齐了（${lang}）`, async ({ page }) => {
    test.setTimeout(60_000);
    const { errors, ui, place, button, near, listen, face, visit, allLit } = visitor(page, lang), rooms = Object.keys(BELOW);
    await preload(page, [...UPSTAIRS, 'arcade-key', 'contemplation-key'], ['workshop:ros-car'], ['record-shop', 'arcade', 'corridor', 'contemplation']);
    await page.goto(`/?place=corridor&lang=${lang}`);
    for (const [id, side] of [['anime-room', 'west'], ['composition-room', 'east']] as const) {
      await face('corridor', side); await near(place(id)).click(); await visit(id, BELOW[id]!);
      await face(id, 'south'); await near(ui(`${id}:door`)).click(); await listen(`${id}:door`, ['enter']);
    }
    await listen('corridor:arrive', ['end']);
    await face('corridor', 'south'); await near(ui('corridor:aft')).click(); await expect(page.getByTestId('lines')).toContainText(c.talks['corridor:aft']!.full!.lines[0]![lang]); await listen('corridor:aft', ['end']);
    await expect(page.getByTestId('lines')).toContainText(lang === 'zh' ? '还没到换班的时候' : 'It isn’t time to change over yet');
    await button(ui('map')).click(); await expect(button(ui('floor.below'))).toHaveAttribute('aria-pressed', 'true'); await allLit(rooms, 8, 4);
    await page.goto(`/?lang=${lang}`); await button(ui('resume')).click(); await button(ui('floor.below')).click(); await allLit(rooms, 8, 4);
    expect(errors).toEqual([]);
  });
}
