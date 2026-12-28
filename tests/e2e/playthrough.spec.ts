import { expect, test } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { validate } from '../../src/content/validate.ts';
import { workTitle } from '../../src/ui/names.ts';
import { settle } from './steps.ts';

const c = validate(readContentDir('content')).content!;
/** Every room in the order it is visited: the way through each talk, as the nodes it goes to, then 'key' or 'end'. */
const ROOMS: { id: string; works: Record<string, string[]>; /** seen just before the keeper is asked: beside them, or on the wall to their right */ before?: string; side?: string; keeper: string[] }[] = [
  { id: 'screening-room', before: 'can', keeper: ['can', 'who', 'open', 'key'],
    works: { 'tatami-galaxy': ['again', 'end'], 'patlabor-2': ['war', 'end'], 'sonny-boy': ['home', 'end'], terrorizers: ['real', 'end'], 'yi-yi': ['head', 'end'] } },
  { id: 'bookshop', keeper: ['four', 'whose', 'end'],
    works: { 'the-trial': ['charge', 'end'], 'vipers-tangle': ['knot', 'end'], 'crime-and-punishment': ['later', 'end'], tractatus: ['first', 'last', 'key'] } },
  { id: 'record-shop', keeper: ['rattle', 'open', 'key'],
    works: { 'koibito-e': ['towhom', 'end'], 'ants-from-up-there': ['end'], 'the-unattended': ['end'] } },
  { id: 'workshop', before: 'sheet', side: 'ros-car', keeper: ['sheet', 'under', 'key'],
    works: { 'learning-ros2': ['how', 'state', 'end'], bsi: ['how', 'end'], 'induction-heads': ['state', 'end'] } },
];

test('走的路线覆盖四间房的全部重点藏品', () => {
  expect(ROOMS.flatMap((r) => Object.keys(r.works)).sort()).toEqual(c.works.filter((w) => w.featured).map((w) => w.id).sort());
});

for (const lang of ['zh', 'en'] as const) {
  test(`从醒来到点亮四间房（${lang}）`, async ({ page }) => {
    test.setTimeout(60_000);
    const errors: string[] = [], ui = (key: string) => c.ui[key]![lang];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(e.message));
    const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
    const near = (name: string) => page.getByTestId('near').getByRole('button', { name, exact: true });
    const place = (id: string) => c.places.find((p) => p.id === id)!.name[lang];

    /** Listens to a talk that has just started and answers along `route`. */
    const listen = async (talk: string, route: string[]) => {
      const choices = page.getByTestId('choices').getByRole('button'), next = page.getByTestId('choices').getByRole('button', { name: ui('next'), exact: true });
      let node = 'start';
      for (const step of route) {
        const all = c.talks[talk]!, here = all[node]!;                                // or whatever stands in for it by now
        const pick = [here, ...(here.instead ?? []).map((o) => all[o.go]!)].flatMap((n) => n.choices).find((x) => (step === 'key' ? x.gives : step === 'end' ? x.end && !x.gives : x.go === step))!;
        await choices.first().waitFor();
        while (await next.isVisible()) await next.click();
        await settle(page);
        await page.getByTestId('choices').getByRole('button', { name: pick[lang], exact: true }).click();
        node = pick.go ?? 'start';
      }
    };
    /** The key's card, then the lamp coming on. */
    const keep = async (room: string) => {
      await expect(page.getByTestId('key')).toContainText(c.keys.find((k) => k.place === room)!.name[lang]);
      await button(ui('putAway')).click();
      await listen(`${room}:lit`, ['end']);
    };

    await page.goto(`/?lang=${lang}`);
    await button(ui('wake')).click();
    await listen('shore:intro', ['wake', 'end']);
    for (const { id, works, before, side, keeper } of ROOMS) {
      await button(ui('map')).click();
      await button(new RegExp(place(id))).click();
      await listen(`${id}:keeper`, ['end']);                                          // who speaks first when you walk in
      await page.getByTestId('turn-left').click();
      for (const [work, route] of Object.entries(works)) {
        await near(workTitle(c.works.find((w) => w.id === work)!, lang)).click();
        await listen(`work:${work}`, route);
        if (route.includes('key')) await keep(id);
      }
      await page.getByTestId('turn-right').click();
      for (const thing of [side, before]) if (thing) {
        const here = await near(ui(`${id}:${thing}`)).isVisible();
        if (!here) await page.getByTestId('turn-right').click();
        await near(ui(`${id}:${thing}`)).click();
        await listen(`${id}:${thing}`, ['end']);
        if (!here) await page.getByTestId('turn-left').click();
      }
      await near(c.keepers.find((k) => k.place === id)!.name[lang]).click();
      await listen(`${id}:keeper`, keeper);
      if (keeper.includes('key')) await keep(id);
    }

    const allLit = async () => {
      for (const { id } of ROOMS) await expect(button(new RegExp(`${place(id)}.*${ui('lit')}`))).toBeVisible();
      await button(ui('items')).click();
      const slots = page.getByTestId('items').getByTestId('key-slot');
      await expect(slots).toHaveCount(4);
      await expect(slots.getByRole('button')).toHaveCount(4);
      await expect(page.getByTestId('items').getByTestId('thing')).toHaveCount(1);
      await expect(page.getByTestId('items').locator('.hint')).toHaveCount(0);
    };
    await button(ui('map')).click();
    await expect(button(new RegExp(`^${ui('bottles')}.*\\d`))).toBeVisible();                     // some have come ashore, unread
    await allLit();
    await page.goto(`/?lang=${lang}`);
    await button(ui('resume')).click();
    await allLit();
    expect(errors).toEqual([]);
  });
}
