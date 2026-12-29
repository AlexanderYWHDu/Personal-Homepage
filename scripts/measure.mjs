// Frame times in a real Edge window with the refresh-rate cap off. Run `npm run build` first.
// node scripts/measure.mjs [place] [seconds for each view, 3 if left out]; places: [record-shop | bookshop | screening-room | workshop | shore
//                           | arcade | contemplation | anime-room | composition-room | corridor | aft | fore | items]
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const place = process.argv[2] ?? 'record-shop', items = place === 'items';   // aft: the engine room, fore: the captain's room; neither opens without its keys
const sizes = [[1280, 720, 1], [1600, 1000, 2]], SECONDS = Number(process.argv[3] ?? 3);
const save = { v: 1, started: true, seen: ['workshop:ros-car', 'anime-room:kotori', 'composition-room:midi', 'composition-room:headphones'],
  keys: ['record-shop', 'bookshop', 'screening-room', 'workshop', 'arcade', 'contemplation', 'anime-room', 'composition-room', 'fore'].map((r) => `${r}-key`), lang: 'zh', sound: false, paint: true };
const server = await preview({ preview: { port: 5192, strictPort: true }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'msedge', headless: false, args: ['--disable-gpu-vsync', '--disable-frame-rate-limit',
  '--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] /* a covered window would stop drawing */ });
for (const [width, height, deviceScaleFactor] of sizes) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  page.on('crash', () => { console.error(`页面崩溃：${place} ${width}×${height}`); process.exit(1); });
  if (items || place === 'aft' || place === 'fore') await page.addInitScript((s) => localStorage.setItem('offshore.v1', s), JSON.stringify(save));
  await page.goto(`http://localhost:5192/?place=${items ? 'record-shop' : place}&lang=zh`);
  await page.getByTestId('near').getByRole('button').first().waitFor();
  if (items) { await page.getByRole('button', { name: '道具栏', exact: true }).click(); await page.locator('canvas[data-live]').waitFor(); }
  const turns = await page.getByTestId('turn-right').count();
  for (const view of items ? ['道具栏'] : turns ? ['一', '二', '三', '四'] : ['一']) {
    await page.waitForTimeout(1300);
    const r = await page.evaluate((ms) => new Promise((done) => {
      const canvas = document.querySelector('canvas'), gl = canvas.getContext('webgl2');
      const drain = () => { gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); return performance.now(); };
      // Frames queue up on the GPU, so single times mean nothing: count them between two moments when the queue is empty
      let frames = 0; const from = drain();
      const tick = () => {
        frames++;
        if (performance.now() - from < ms) { requestAnimationFrame(tick); return; }
        done({ mean: (drain() - from) / frames, quality: canvas.dataset.quality });
      };
      requestAnimationFrame(tick);
    }), SECONDS * 1000);
    console.log(`${place} ${width}×${height} @${deviceScaleFactor}x ${view}  平均 ${r.mean.toFixed(1)} ms  画质档 ${r.quality}`);
    if (!items && turns) await page.getByTestId('turn-right').click();
  }
  await page.close();
}
await browser.close();
await server.close();
