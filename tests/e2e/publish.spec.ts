// The built site as it will be served: under a folder of its own, by a server that knows nothing else.
import { createReadStream, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { expect, test } from '@playwright/test';
import { readContentDir } from '../../src/content/plugin.ts';
import { btn } from './steps.ts';

const BASE = '/Personal-Homepage/', DIST = join(import.meta.dirname, '../../dist');
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2', '.xml': 'application/xml' };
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
  test('有一句说明、直接看的两条路和 GitHub 链接', async ({ page }) => { await page.goto(`${origin}${BASE}`); const note = page.locator('noscript p'); await expect(note).toBeVisible(); expect(await note.evaluate((e) => (e as HTMLElement).innerText)).toMatch(/打开 JavaScript[\s\S]*need JavaScript/); 
    expect(await note.locator('a').evaluateAll((l) => l.map((a) => a.getAttribute('href')))).toEqual(['./ashore/', './ashore/en/', expect.stringMatching(/^https:\/\/github\.com\//)]);
    for (const [i, lang] of ['zh', 'en'].entries()) { await page.goto(`${origin}${BASE}`); await note.locator('a').nth(i).click(); await expect(page).toHaveURL(`${origin}${BASE}ashore/${lang === 'en' ? 'en/' : ''}`); await expect(page.locator('html')).toHaveAttribute('lang', new RegExp(`^${lang}`)); }
  });
});

const PAGES = () => readdirSync(join(DIST, 'ashore'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('index.html')).map((f) => `ashore/${f.replaceAll('\\', '/').replace(/index\.html$/, '')}`);
const source = (path: string) => readFileSync(join(DIST, path, 'index.html'), 'utf8');
test('直接看：顺着链接走得到每一页，每个站内链接都打得开，编号都存在', async ({ request }) => {
  const seen = new Map<string, string>(), todo = [`${origin}${BASE}ashore/`], links: [string, string][] = [], files = new Set<string>();
  while (todo.length) {
    const url = todo.pop()!; if (seen.has(url)) continue;
    const r = await request.get(url); expect(r.status(), url).toBe(200); const html = await r.text(); seen.set(url, html);
    for (const [, tag, at] of html.matchAll(/<(\w+)\b[^>]*?\s(?:href|src|data-src)="([^"]*)"/g)) {
      const to = new URL(at!.replaceAll('&amp;', '&'), url); if (to.origin !== origin) continue;
      expect(to.pathname.startsWith(BASE), `${url} → ${at}`).toBe(true); const hash = to.hash; to.hash = ''; to.search = '';
      if (tag === 'a' && to.pathname.startsWith(`${BASE}ashore/`)) { links.push([to.href, hash]); if (to.pathname.endsWith('.xml')) files.add(to.href); else todo.push(to.href); } else files.add(to.href);
    }
  }
  expect([...seen.keys()].map((u) => u.slice(origin.length + BASE.length)).sort()).toEqual(PAGES().sort()); expect(seen.size).toBeGreaterThan(50);
  for (const f of files) expect((await request.head(f)).status(), f).toBe(200);
  const kinds = /^#(note|paper|post)$/; for (const [url, hash] of links) if (hash && !(kinds.test(hash) && url.endsWith('/writing/'))) expect(seen.get(url), url + hash).toContain(`id="${hash.slice(1)}"`);
});
for (const lang of ['中文', '英文']) test(`直接看：${lang}每一页打开都没有报错，不请求别人的域名`, async ({ page }) => {
  test.setTimeout(60_000); const bad: string[] = [];
  page.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`); }); page.on('request', (r) => { if (!r.url().startsWith(origin) && !/^(data|blob):/.test(r.url())) bad.push(r.url()); }); page.on('pageerror', (e) => bad.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') bad.push(m.text()); });
  for (const p of PAGES().filter((o) => o.startsWith('ashore/en/') === (lang === '英文'))) await page.goto(`${origin}${BASE}${p}`);
  expect(bad).toEqual([]);
});
test('直接看：4 Mbps 下 2 秒内看得见字', async ({ browser }) => {
  test.setTimeout(40_000);
  for (const p of ['ashore/', 'ashore/record-shop/', 'ashore/writing/self-control/']) {
    const context = await browser.newContext(), page = await context.newPage(), cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 40, downloadThroughput: 500_000, uploadThroughput: 500_000 });
    await page.goto(`${origin}${BASE}${p}`, { waitUntil: 'commit' });
    const at = await page.evaluate(() => new Promise<number>((ok) => { new PerformanceObserver((l) => { const e = l.getEntriesByName('first-contentful-paint')[0]; if (e) ok(e.startTime); }).observe({ type: 'paint', buffered: true }); }));
    console.log(p, Math.round(at)); expect(at, p).toBeLessThan(2000); await context.close();
  }
});
test('直接看：主页图片不超过 900 KB，栏目页首屏不超过 500 KB；都不加载 3D', async ({ page }) => {
  let sum = 0; const scripts: string[] = [];
  page.on('response', async (r) => { const u = new URL(r.url()).pathname; if (/\.(webp|jpg|png|svg)$/.test(u)) sum += statSync(join(DIST, u.slice(BASE.length))).size; if (u.endsWith('.js')) scripts.push(u); });
  for (const p of PAGES().filter((o) => /^ashore\/([a-z-]+\/)?$/.test(o) && o !== 'ashore/en/')) { sum = 0; await page.goto(`${origin}${BASE}${p}`, { waitUntil: 'networkidle' }); expect(sum, p).toBeGreaterThan(50_000); expect(sum, p).toBeLessThan((p === 'ashore/' ? 900 : 500) * 1024); }
  for (const f of new Set(scripts)) expect(readFileSync(join(DIST, f.slice(BASE.length)), 'utf8'), f).not.toMatch(/WebGLRenderer/);
});
test('直接看：不提那几个要自己找到的地方', () => {
  const files = readContentDir('content'), hidden = (files['places.yaml'] as { id: string; name: { zh: string; en: string } }[]).filter((p) => ['corridor', 'aft', 'fore'].includes(p.id)); expect(hidden).toHaveLength(3);
  for (const p of PAGES()) for (const o of hidden) for (const name of [o.name.zh, o.name.en]) expect(source(p).toLowerCase().includes(name.toLowerCase()), `${p}: ${name}`).toBe(false);
  expect(JSON.stringify(files['ashore.yaml'])).not.toMatch(/船|航行|动力室|钥匙|\bship\b|\bsail|voyage|captain|engine|\bkeys?\b/i);
});
test('直接看：预览图都在，1200×630', async ({ page }) => {
  await page.goto(`${origin}${BASE}ashore/`); const home = source('ashore/').match(/rel="canonical" href="([^"]+)ashore\/"/)![1]!, shots = new Set(PAGES().map((p) => source(p).match(/og:image" content="([^"]+)"/)![1]!)); expect(shots.size).toBe(9);
  for (const s of shots) { expect(s.startsWith(home), s).toBe(true); expect(await page.evaluate(async (src) => { const i = new Image(); i.src = src; await i.decode(); return [i.naturalWidth, i.naturalHeight]; }, `${origin}${BASE}${s.slice(home.length)}`), s).toEqual([1200, 630]); }
});
