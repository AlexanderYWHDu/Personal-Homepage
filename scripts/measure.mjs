// Frame times in a real Edge window with the refresh-rate cap off. Run `npm run build` first.
import { chromium } from '@playwright/test';
import { preview } from 'vite';

const sizes = [[1280, 720, 1], [1600, 1000, 2]], SECONDS = 4;
const server = await preview({ preview: { port: 5192, strictPort: true }, logLevel: 'error' });
const browser = await chromium.launch({ channel: 'msedge', headless: false, args: ['--disable-gpu-vsync', '--disable-frame-rate-limit'] });
for (const [width, height, deviceScaleFactor] of sizes) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor });
  await page.goto('http://localhost:5192/?place=record-shop&lang=zh');
  await page.getByTestId('turn-right').waitFor();
  for (const view of ['北', '东', '南', '西']) {
    await page.waitForTimeout(1300);
    const r = await page.evaluate((ms) => new Promise((done) => {
      const canvas = document.querySelector('canvas'), times = [];
      let last = performance.now(); const until = last + ms;
      const tick = (now) => {
        times.push(now - last); last = now;
        if (now < until) { requestAnimationFrame(tick); return; }
        times.sort((a, b) => a - b);
        done({ mean: times.reduce((a, b) => a + b) / times.length, p95: times[Math.floor(times.length * 0.95)], quality: canvas.dataset.quality });
      };
      requestAnimationFrame(tick);
    }), SECONDS * 1000);
    console.log(`${width}×${height} @${deviceScaleFactor}x ${view}  平均 ${r.mean.toFixed(1)} ms  95% ${r.p95.toFixed(1)} ms  画质档 ${r.quality}`);
    await page.getByTestId('turn-right').click();
  }
  await page.close();
}
await browser.close();
await server.close();
