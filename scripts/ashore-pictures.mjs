// Takes the pictures for the pages under ashore/ into public/ashore/img/: the rooms, the things you can hold, and the desk on the front page.
//   node scripts/ashore-pictures.mjs [rooms] [items] [desk]        (nothing named: all of them)
// Works from the source, so there is no need to build first. Run it again whenever a room has changed. PW_CHANNEL picks the browser, as for the tests.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';
import { parse } from 'yaml';

const PORT = 5197, OUT = 'public/ashore/img', AT_ONCE = 3, HOME = `http://localhost:${PORT}`;
const read = (name) => parse(readFileSync(`content/${name}.yaml`, 'utf8'));
const places = read('places').filter((p) => p.open && p.key), items = read('items'), keys = read('keys').map((k) => k.id);
/** How often to turn right before taking the picture behind a room's own page. */
const TURNS = { 'record-shop': 3 };

const known = ['rooms', 'items', 'desk'], asked = process.argv.slice(2), wrong = asked.filter((o) => !known.includes(o));
if (wrong.length) { console.error(`不认识 ${wrong.join(' ')}，可以写：${known.join(' ')}`); process.exit(1); }
const wants = (what) => !asked.length || asked.includes(what);

/** The pages are for people who have never met the robots, so the rooms are taken while nobody is in. Each room builds its own in one line.
 *  Nor do they give away the ways down: the floors are laid without them. */
const alone = new Set(), flat = new Set(), empty = {
  name: 'nobody-in', enforce: 'pre',
  transform(code, id) {
    const room = /[\\/]src[\\/]rooms[\\/]([a-z-]+)\.ts$/.exec(id.split('?')[0])?.[1];
    if (room === 'shell') for (const [was, is] of [['if (hatch) {', 'if (false) {'], ["parent.userData.way = { kind: 'hatch'", "parent.visible = false; parent.userData.way = { kind: 'hatch'"]]) { if (!code.includes(was)) throw new Error(`shell.ts: 没找到 ${was}`); code = code.replace(was, is); flat.add(was); }
    if (room === 'screening-room') { const round = /\n  \/\/ Round the hatch the boards are darker[\s\S]*?(?=\n\};)/; if (!round.test(code)) throw new Error('screening-room.ts: 没找到画在地板上的活板门'); code = code.replace(round, ''); flat.add(room); }
    const line = /const \w+ = build(?:Jazzy|Catalogue|TwentyFour|Draft|Coin|Cel|Rest|Whether)\(kit, (\w+)\);/;
    if (!room || !line.test(code)) return room === 'shell' ? code : null;
    alone.add(room); return code.replace(line, (all, spot) => `${all} ${spot}.visible = false;`);
  },
};
mkdirSync(OUT, { recursive: true });
const server = await (await createServer({ server: { port: PORT, strictPort: true, hmr: false }, plugins: [empty], logLevel: 'error' })).listen(), channel = process.env.PW_CHANNEL ?? 'msedge';
const browser = await chromium.launch({ ...(channel ? { channel } : {}), args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });

/** Somebody who has been everywhere and holds every key, so that no picture gives a hiding place away. */
const save = JSON.stringify({ v: 1, started: true, seen: items.map((o) => `${o.place}:${o.id}`), keys, visited: ['corridor'], lang: 'en', sound: false, paint: true });
async function open(url, viewport, deviceScaleFactor = 1) {
  const context = await browser.newContext({ viewport, deviceScaleFactor, reducedMotion: 'reduce' }), page = await context.newPage();
  await page.addInitScript((s) => localStorage.setItem('offshore.v1', s), save);
  await page.goto(HOME + url); await page.getByTestId('near').getByRole('button').first().waitFor({ state: 'attached' });
  return page;
}
/** Cuts a picture down to size, keeping the middle, and writes it. */
async function write(page, png, name, width, height, quality, over = 1.02) {
  const type = name.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
  const data = await page.evaluate(async ([src, w, h, type, quality, over]) => {
    const image = new Image(); image.src = src; await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = canvas.getContext('2d'), k = Math.max(w / image.width, h / image.height) * over;      // a hair over, so that no edge shows
    g.imageSmoothingQuality = 'high'; g.drawImage(image, (w - image.width * k) / 2, (h - image.height * k) / 2, image.width * k, image.height * k);
    return canvas.toDataURL(type, quality);
  }, [`data:image/png;base64,${png.toString('base64')}`, width, height, type, quality, over]);
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(`${OUT}/${name}`, bytes); console.log(`${String(Math.round(bytes.length / 1024)).padStart(5)} KB  ${name}`);
}

async function room(id) {
  const page = await open(`/?place=${id}&lang=en`, { width: 2060, height: 900 }), stage = page.locator('.stage');
  await page.addStyleTag({ content: '.stage > :not(.picture), .log { visibility: hidden !important }' });
  const look = async (turns) => { for (let i = 0; i < turns; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(700); return stage.screenshot(); };
  const front = await look(0), turns = TURNS[id] ?? 0;
  if (flat.size < 2 || (id === 'screening-room' && !flat.has(id))) throw new Error('地上的活板门还在');
  if (!alone.has(id)) throw new Error(`${id}: 没找到看店的是在哪一行造出来的`);
  await write(page, front, `${id}.jpg`, 1200, 630, 0.82); await write(page, turns ? await look(turns) : front, `${id}.webp`, 1600, 900, 0.84);
  await page.context().close();
}
async function things() {
  const page = await open('/?place=shore&lang=en', { width: 1280, height: 900 }, 4);
  await page.getByRole('button', { name: 'Items' }).click();
  await page.addStyleTag({ content: '.slots .model { border-radius: 0 } .slots button { padding: 0; border: 0; box-shadow: none !important; background: #1d3a40 !important }' });
  for (const o of items) {
    const model = page.getByTestId('thing').filter({ hasText: o.name.en }).locator('.model');
    await model.locator('canvas[data-ready]').waitFor(); await page.waitForTimeout(400);
    await write(page, await model.screenshot(), `item-${o.id}.webp`, 480, 600, 0.82);
  }
  await page.context().close();
}

/** The desk: across, upright for a phone, and as the picture a link shows; the bare table, for the page with the writing on it; and where the things lie. */
async function desk() {
  const page = await browser.newPage(); page.on('pageerror', (e) => console.error(e.message)); await page.goto(`${HOME}/ashore/about/`);
  const draw = (shape) => page.evaluate(async (o) => (await import('/src/desk/scene.ts')).drawDesk(o), shape), bytes = (o) => Buffer.from(o.png.split(',')[1], 'base64');
  const lie = {};
  for (const [shape, name, quality] of [['wide', 'desk.webp', 0.8], ['tall', 'desk-tall.webp', 0.78]]) {
    const { width, height, things, ...o } = await draw(shape); await write(page, bytes(o), name, width, height, quality, 1); lie[shape] = { width, height, things };
  }
  await write(page, bytes(await draw('share')), 'home.jpg', 1200, 630, 0.84); await write(page, bytes(await draw('top')), 'table.webp', 1600, 900, 0.6);
  writeFileSync('src/ashore/desk.json', `${JSON.stringify(lie, null, 1).replace(/\[\s+([\d.]+),\s+([\d.]+)\s+\]/g, '[$1, $2]')}\n`);
  // The four houses, out of the picture the game shows of itself
  const share = readFileSync('public/share.jpg').toString('base64'), island = await page.evaluate(async (src) => {
    const m = new Image(); m.src = `data:image/jpeg;base64,${src}`; await m.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: 690, height: 400 }); canvas.getContext('2d').drawImage(m, 257, 72, 724, 420, 0, 0, 690, 400); return canvas.toDataURL('image/png');
  }, share);
  await write(page, Buffer.from(island.split(',')[1], 'base64'), 'island.webp', 345, 200, 0.82);
  await page.close();
}

const jobs = [...(wants('rooms') ? places.map((p) => () => room(p.id)) : []), ...(wants('items') ? [things] : []), ...(wants('desk') ? [desk] : [])];
let failed = null;
try { await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let job; (job = jobs.shift());) await job(); })); } catch (e) { failed = e; console.error(e); }
await browser.close(); await server.close();
process.exit(failed ? 1 : 0);
