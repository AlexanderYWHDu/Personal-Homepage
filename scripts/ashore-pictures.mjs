// Takes the pictures for the pages under ashore/ from the built game, into public/ashore/img/.
//   npm run build && node scripts/ashore-pictures.mjs [rooms] [items] [rest] [home]        (nothing named: all of them)
// Run it again whenever a room has changed. `home` shoots the front page as built, so build again first if the rooms are new. PW_CHANNEL picks the browser, as for the tests.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { preview } from 'vite';
import { parse } from 'yaml';

const PORT = 5197, OUT = 'public/ashore/img', AT_ONCE = 3, HOME = `http://localhost:${PORT}`;
const read = (name) => parse(readFileSync(`content/${name}.yaml`, 'utf8'));
const places = read('places').filter((p) => p.open && p.key), items = read('items'), keys = read('keys').map((k) => k.id);
/** How often to turn right before taking the picture behind a room's own page. */
const TURNS = { 'record-shop': 3 };

if (!existsSync('dist/index.html')) { console.error('没有 dist/，先运行 npm run build'); process.exit(1); }
const known = ['rooms', 'items', 'rest', 'home'], asked = process.argv.slice(2), wrong = asked.filter((o) => !known.includes(o));
if (wrong.length) { console.error(`不认识 ${wrong.join(' ')}，可以写：${known.join(' ')}`); process.exit(1); }
const wants = (what) => !asked.length || asked.includes(what);

mkdirSync(OUT, { recursive: true });
const server = await preview({ preview: { port: PORT, strictPort: true }, logLevel: 'error' }), channel = process.env.PW_CHANNEL ?? 'msedge';
const browser = await chromium.launch({ ...(channel ? { channel } : {}), args: ['--use-angle=d3d11', '--ignore-gpu-blocklist'] });

/** Somebody who has been everywhere and holds every key, so that no picture gives a hiding place away. */
const save = JSON.stringify({ v: 1, started: true, seen: items.map((o) => `${o.place}:${o.id}`), keys, visited: ['corridor'], lang: 'en', sound: false, paint: true });
async function open(url, viewport, deviceScaleFactor = 1, moving = false) {
  const context = await browser.newContext({ viewport, deviceScaleFactor, reducedMotion: moving ? 'no-preference' : 'reduce' }), page = await context.newPage();
  if (moving) await page.clock.install({ time: 0 });
  await page.addInitScript((s) => localStorage.setItem('offshore.v1', s), save);
  await page.goto(HOME + url); await page.getByTestId('near').getByRole('button').first().waitFor({ state: 'attached' });
  return page;
}
/** Cuts a picture down to size, keeping the middle, and writes it. */
async function write(page, png, name, width, height, quality) {
  const type = name.endsWith('.jpg') ? 'image/jpeg' : 'image/webp';
  const data = await page.evaluate(async ([src, w, h, type, quality]) => {
    const image = new Image(); image.src = src; await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h }), g = canvas.getContext('2d'), k = Math.max(w / image.width, h / image.height) * 1.02;      // a hair over, so that no edge shows
    g.imageSmoothingQuality = 'high'; g.drawImage(image, (w - image.width * k) / 2, (h - image.height * k) / 2, image.width * k, image.height * k);
    return canvas.toDataURL(type, quality);
  }, [`data:image/png;base64,${png.toString('base64')}`, width, height, type, quality]);
  const bytes = Buffer.from(data.split(',')[1], 'base64');
  writeFileSync(`${OUT}/${name}`, bytes); console.log(`${String(Math.round(bytes.length / 1024)).padStart(5)} KB  ${name}`);
}

async function room(id) {
  const page = await open(`/?place=${id}&lang=en`, { width: 2060, height: 900 }), stage = page.locator('.stage');
  await page.addStyleTag({ content: '.stage > :not(canvas), .log { visibility: hidden !important }' });
  const look = async (turns) => { for (let i = 0; i < turns; i++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(700); return stage.screenshot(); };
  if (id === 'shore') {
    await write(page, await look(0), 'sea.webp', 1600, 900, 0.7); await write(page, await look(1), 'sky.webp', 1600, 900, 0.7);
  } else {
    const front = await look(0), turns = TURNS[id] ?? 0;
    await write(page, front, `${id}-small.webp`, 640, 420, 0.86); await write(page, front, `${id}.jpg`, 1200, 630, 0.82);
    await write(page, turns ? await look(turns) : front, `${id}.webp`, 1600, 900, 0.84);
  }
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

/** Whoever keeps the composition room, in time with the music: one beat, there and back, in eight pictures side by side. The page's clock is wound on by hand, so that they are evenly apart. */
async function rest() {
  const COUNT = 8, W = 220, H = 330, STEP = 302, page = await open('/?place=composition-room&lang=en', { width: 2060, height: 900 }, 1, true), shots = [];
  await page.getByTestId('near').getByRole('button', { name: /computer/i }).click(); await page.getByTestId('tracks').getByRole('button', { name: /^Play/ }).first().click(); await page.keyboard.press('Escape');
  await page.addStyleTag({ content: '.stage > :not(canvas), .log, .toast, body > :not(#app) { visibility: hidden !important }' }); await page.clock.pauseAt(8000);
  for (let i = 0; i < COUNT; i++) { await page.clock.runFor(STEP); shots.push((await page.locator('.stage').screenshot()).toString('base64')); }
  const data = await page.evaluate(async ([shots, W, H]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: shots.length * W, height: H }), g = canvas.getContext('2d'); g.imageSmoothingQuality = 'high';
    for (const [i, shot] of shots.entries()) { const m = new Image(); m.src = `data:image/png;base64,${shot}`; await m.decode(); g.drawImage(m, m.width * 0.585, m.height * 0.38, m.height * 0.4, m.height * 0.6, i * W, 0, W, H); }
    return canvas.toDataURL('image/webp', 0.82);
  }, [shots, W, H]);
  const bytes = Buffer.from(data.split(',')[1], 'base64'); writeFileSync(`${OUT}/rest.webp`, bytes); console.log(`${String(Math.round(bytes.length / 1024)).padStart(5)} KB  rest.webp`); await page.context().close();
}

/** The front page with every lamp on, and nothing but its name and its rooms. */
async function home() {
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, hasTouch: true, isMobile: true }), page = await context.newPage();
  await page.goto(`${HOME}/ashore/en/`, { waitUntil: 'networkidle' }); await page.addStyleTag({ content: '.bar, .skip, .sign small { display: none !important } .sign { padding-top: 14px !important }' }); await page.waitForTimeout(400);
  await write(page, await page.screenshot(), 'home.jpg', 1200, 630, 0.84); await context.close();
}

const jobs = [...(wants('rooms') ? ['shore', ...places.map((p) => p.id)].map((id) => () => room(id)) : []), ...(wants('items') ? [things] : []), ...(wants('rest') ? [rest] : []), ...(wants('home') ? [home] : [])];
let failed = null;
try { await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let job; (job = jobs.shift());) await job(); })); } catch (e) { failed = e; console.error(e); }
await browser.close(); await server.close();
process.exit(failed ? 1 : 0);
