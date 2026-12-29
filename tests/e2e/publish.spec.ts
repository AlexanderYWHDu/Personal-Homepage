// The built site as it will be served: under a folder of its own, by a server that knows nothing else.
import { createReadStream, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import { btn } from './steps.ts';

const BASE = '/Personal-Homepage/', DIST = join(import.meta.dirname, '../../dist');
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
let server: Server, origin: string;
test.beforeAll(async () => {
  server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url!, 'http://x').pathname), file = join(DIST, path.slice(BASE.length) + (path.endsWith('/') ? 'index.html' : ''));
    if (!path.startsWith(BASE) || !statSync(file, { throwIfNoEntry: false })?.isFile()) { res.writeHead(404).end(); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'content-length': statSync(file).size }); createReadStream(file).pipe(res);
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok)); origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
test.afterAll(() => { server.closeAllConnections(); server.close(); });

test('放在子路径下：标题页、岸边、几间房、图片、地图和曲子都加载得到，没有 404，只请求自己的域名', async ({ page }) => {
  test.setTimeout(40_000); const bad: string[] = [], asked: string[] = [];
  page.on('response', (r) => { asked.push(r.url()); if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); }); page.on('requestfailed', (r) => { if (!/ERR_ABORTED/.test(r.failure()?.errorText ?? '')) bad.push(r.url()); }); page.on('pageerror', (e) => bad.push(e.message));
  await page.goto(`${origin}${BASE}?lang=zh`); await btn(page, '醒来').click(); await btn(page, '跳过').click(); await page.getByTestId('near').getByRole('button', { name: '海' }).waitFor();
  await btn(page, '地图').click(); await page.getByRole('button', { name: /唱片店/ }).click(); await page.getByTestId('near').getByRole('button').first().waitFor();
  await page.goto(`${origin}${BASE}?place=composition-room&lang=zh`); await page.getByTestId('near').getByRole('button', { name: '电脑' }).click(); await page.getByTestId('tracks').getByRole('button', { name: /^播放/ }).first().click(); await expect(page.getByTestId('tracks').getByRole('slider')).toBeVisible();
  expect(bad).toEqual([]); for (const kind of [/songs\/.+\.mp3/, /\.woff2/]) expect(asked.some((u) => kind.test(u)), String(kind)).toBe(true);
  const icon = await page.evaluate(async () => { const r = await fetch(document.querySelector<HTMLLinkElement>('link[rel=icon]')!.href); return [r.status, r.headers.get('content-type')]; }); expect(icon).toEqual([200, 'image/svg+xml']);
  expect(asked.filter((u) => !u.startsWith(origin) && !/^(data|blob):/.test(u))).toEqual([]);
});
test('分享预览齐全，图片存在，尺寸 1200×630，不剧透；地址都是完整的', async ({ page }) => {
  await page.goto(`${origin}${BASE}`); const head = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('meta[property], meta[name]')].map((m) => [m.getAttribute('property') ?? m.getAttribute('name')!, m.getAttribute('content')!])));
  const site = await page.locator('link[rel=canonical]').getAttribute('href'); expect(site).toMatch(/^https:\/\/[^%]+\/$/); expect(head['og:url']).toBe(site);
  expect(head).toMatchObject({ 'og:type': 'website', 'og:image': `${site}share.jpg`, 'og:image:width': '1200', 'og:image:height': '630', 'twitter:card': 'summary_large_image' });
  for (const k of ['og:title', 'og:description', 'og:image:alt', 'description']) { expect(head[k], k).toBeTruthy(); expect(head[k], k).not.toMatch(/船|航行|\bship|\bsail|captain/i); }
  expect(await page.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, `${origin}${BASE}share.jpg`)).toEqual([1200, 630]);
  expect(statSync(join(DIST, 'share.jpg')).size).toBeLessThan(300_000); expect(readFileSync(join(DIST, 'index.html'), 'utf8')).not.toContain('%SITE%');
});
test.describe('没有 JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('有一句说明和 GitHub 链接', async ({ page }) => { await page.goto(`${origin}${BASE}`); const note = page.locator('noscript p'); await expect(note).toBeVisible(); expect(await note.evaluate((e) => (e as HTMLElement).innerText)).toMatch(/打开 JavaScript[\s\S]*need JavaScript/); await expect(note.locator('a')).toHaveAttribute('href', /^https:\/\/github\.com\//); });
});
