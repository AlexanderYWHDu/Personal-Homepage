// How long a frame takes, in a real Edge window with the refresh-rate cap off; and how long the picture ever stands still.
//   node scripts/measure.mjs [place …|all] [--seconds 1] [--large] [--dist dir]      each view three times, the middle one counts
//   node scripts/measure.mjs --entry [--dist dir]                                    a first visit, with nothing compiled beforehand
// Places: shore record-shop bookshop screening-room workshop arcade contemplation anime-room composition-room corridor aft fore, and items
// (aft: the engine room, fore: the captain's room). Builds the site first unless --dist says which build to look at.
// Every lamp is lit. Ends with 1 if anything is over its line, or if the page reports an error: a room that failed to draw is always fast.
import { chromium } from '@playwright/test';
import { build, preview } from 'vite';

const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; }, flag = (name) => { const i = args.indexOf(name); return i >= 0 && !!args.splice(i, 1); };
const SECONDS = Number(take('--seconds') ?? 1), dist = take('--dist'), large = flag('--large'), entry = flag('--entry'), PORT = 5192, HOME = `http://localhost:${PORT}`;
const ROOMS = ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room'], ALL = ['shore', ...ROOMS, 'corridor', 'aft', 'fore', 'items'];
const wrong = args.filter((o) => o !== 'all' && !ALL.includes(o)); if (wrong.length) { console.error(`不认识 ${wrong.join(' ')}，可以写：all ${ALL.join(' ')}`); process.exit(1); }
const places = args.includes('all') ? ALL : args.length ? args : ['record-shop'];
const SIZES = [{ width: 1280, height: 720, scale: 1, line: 12 }, { width: 1600, height: 1000, scale: 2, line: 18 }].filter((o) => !large || o.scale === 2), STILL = 500;
const save = JSON.stringify({ v: 1, started: true, seen: ['workshop:ros-car', 'anime-room:kotori', 'composition-room:midi', 'composition-room:headphones'], keys: [...ROOMS, 'fore'].map((r) => `${r}-key`), lang: 'zh', sound: false, paint: true });

if (!dist) await build({ logLevel: 'error' });
const server = await preview({ preview: { port: PORT, strictPort: true }, ...(dist ? { build: { outDir: dist } } : {}), logLevel: 'error' });
const AWAKE = ['--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'];     // a covered window would stop drawing
let over = 0, broken = 0;
const watch = (page, what) => {
  page.on('crash', () => { console.error(`页面崩溃：${what}`); process.exit(1); });
  page.on('pageerror', (e) => { broken++; console.error(`${what} 报错：${e.message}`); });
  page.on('console', (m) => { if (m.type() === 'error' || /THREE|GL_INVALID|WebGL/.test(m.text())) { broken++; console.error(`${what} 报错：${m.text().slice(0, 400)}`); } });
};
const near = (page) => page.getByTestId('near').getByRole('button').first().waitFor({ state: 'attached', timeout: 30_000 });

async function frames() {
  const browser = await chromium.launch({ channel: 'msedge', headless: false, args: ['--disable-gpu-vsync', '--disable-frame-rate-limit', ...AWAKE] });
  for (const place of places) for (const { width, height, scale, line } of SIZES) {
    const items = place === 'items', what = `${place} ${width}×${height} @${scale}x`, page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale }); watch(page, what);
    await page.addInitScript((s) => localStorage.setItem('offshore.v1', s), save);
    await page.goto(`${HOME}/?place=${items ? 'record-shop' : place}&lang=zh`); await near(page);
    if (items) { await page.getByRole('button', { name: '道具栏', exact: true }).click(); await page.locator('canvas[data-live]').waitFor(); }
    const views = items ? 1 : await page.getByTestId('turn-right').count() ? (place === 'shore' ? 2 : 4) : 1;
    for (let v = 0; v < views; v++) {
      await page.waitForTimeout(1300);
      const r = await page.evaluate(async (ms) => {
        const canvas = document.querySelector('canvas'), gl = canvas.getContext('webgl2'), times = [];
        const drain = () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now(); };
        // Frames queue up on the GPU, so single times mean nothing: count them between two moments when the queue is empty
        for (let n = 0; n < 3; n++) times.push(await new Promise((done) => { let count = 0; const from = drain(), tick = () => { count++; if (performance.now() - from < ms) requestAnimationFrame(tick); else done((drain() - from) / count); }; requestAnimationFrame(tick); }));
        return { times, quality: canvas.dataset.quality };
      }, SECONDS * 1000);
      const mean = [...r.times].sort((a, b) => a - b)[1], bad = mean > line || r.quality !== '0'; if (bad) over++;
      console.log(`${what} ${'一二三四'[v]}  ${mean.toFixed(1)} ms（${r.times.map((t) => t.toFixed(1)).join(' ')}）  画质档 ${r.quality}${bad ? '  超' : ''}`);
      if (views > 1) await page.getByTestId('turn-right').click();
    }
    await page.close();
  }
  await browser.close();
}

/** A browser that has never seen the page and keeps no compiled shaders, at the ordinary refresh rate. */
async function firstVisit(url, seed, walk) {
  const browser = await chromium.launch({ channel: 'msedge', headless: false, args: ['--disable-gpu-shader-disk-cache', '--disable-gpu-program-cache', ...AWAKE] }), page = await browser.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 });
  watch(page, url);
  await page.addInitScript((s) => { if (s) localStorage.setItem('offshore.v1', s); window.gap = 0; let last = 0; const tick = (t) => { if (last) window.gap = Math.max(window.gap, performance.now() - last); last = performance.now(); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }, seed);
  const began = Date.now(); let from = began;
  const mark = async (what) => { const gap = await page.evaluate(() => { const g = window.gap; window.gap = 0; return g; }), bad = gap > STILL; if (bad) over++; console.log(`${what.padEnd(14, '　')} 最长停顿 ${gap.toFixed(0).padStart(5)} ms   用时 ${((Date.now() - from) / 1000).toFixed(1)} s${bad ? '  超' : ''}`); from = Date.now(); };
  await page.goto(`${HOME}${url}`); await walk(page, mark); await browser.close();
}
async function entrance() {
  const b = (page, name) => page.getByRole('button', { name, exact: true }), thing = (page, talk) => page.locator(`.near [data-talk="${talk}"]`);
  const map = async (page, name) => { await b(page, '地图').click(); await page.getByTestId('map').getByRole('button', { name }).first().click(); await near(page); await page.waitForTimeout(1500); };
  const quiet = async (page) => { for (let i = 0; i < 40 && !await page.getByTestId('choices').getByRole('button').count(); i++) { const on = b(page, '往下听'); if (!await on.count()) break; await on.click(); } };
  await firstVisit('/?lang=zh', null, async (page, mark) => {
    await b(page, '醒来').waitFor(); await mark('标题'); await b(page, '醒来').click(); await b(page, '跳过').click(); await near(page); await page.waitForTimeout(1500); await mark('到岸边');
    await page.getByTestId('turn-right').click(); await page.waitForTimeout(1500); await mark('转身看岛');
    await thing(page, 'place:record-shop').dispatchEvent('click'); await page.locator('.near [data-talk^="record-shop:"]').first().waitFor({ state: 'attached', timeout: 20_000 }); await page.waitForTimeout(2000); await mark('走进唱片店');
    await quiet(page); await map(page, /^书店/); await mark('地图到书店');
  });
  await firstVisit('/?place=bookshop&lang=zh', save, async (page, mark) => { await near(page); await page.waitForTimeout(1500); await mark('直接到书店'); await map(page, /^放映室/); await mark('地图到放映室'); });
  await firstVisit('/?place=workshop&lang=zh', save, async (page, mark) => { await near(page); await page.waitForTimeout(1500); await mark('直接到工作室'); await b(page, '道具栏').click(); await page.locator('canvas[data-live]').waitFor(); await page.waitForTimeout(2500); await mark('打开道具栏'); });
}

try { await (entry ? entrance() : frames()); } finally { await server.close(); }
console.log(over || broken ? `${over} 处超线，${broken} 处报错` : '全部在线内');
process.exit(over || broken ? 1 : 0);
