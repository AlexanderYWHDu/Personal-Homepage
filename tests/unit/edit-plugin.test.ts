import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, test } from 'vitest';
import { createServer, resolveConfig, type ViteDevServer } from 'vite';
import { contentPlugin } from '../../src/content/plugin.ts';
import { editPlugin } from '../../tools/edit/plugin.ts';

const root = mkdtempSync(join(tmpdir(), 'offshore-serve-')), PORT = 5197, HERE = `localhost:${PORT}`;
let server: ViteDevServer;
beforeAll(async () => {
  cpSync('content', join(root, 'content'), { recursive: true });
  server = await createServer({ configFile: false, logLevel: 'error', cacheDir: join(root, '.vite'), publicDir: false, server: { port: PORT, strictPort: true, watch: null }, optimizeDeps: { noDiscovery: true }, plugins: [contentPlugin(root, true), editPlugin({ root, host: HERE })] });
  await server.listen();
}, 30_000);
afterAll(async () => { await server.close(); rmSync(root, { recursive: true, force: true }); });

function ask(method: string, path: string, headers: Record<string, string> = {}, body?: string): Promise<{ status: number; text: string; type: string }> {
  return new Promise((done, fail) => {
    const r = request({ host: 'localhost', port: PORT, method, path, headers: { host: HERE, ...headers } }, (res) => { let text = ''; res.setEncoding('utf8').on('data', (d) => { text += d; }).on('end', () => done({ status: res.statusCode!, text, type: String(res.headers['content-type']) })); });
    r.on('error', fail); r.end(body);
  });
}
const JSON_ = { 'content-type': 'application/json', origin: `http://${HERE}` }, note = JSON.stringify({ piece: 'me', text: '好' });
const notes = async () => (JSON.parse((await ask('GET', '/edit/api/all')).text) as { notes: { notes: Record<string, string> } }).notes.notes;

test('只认自己的地址', async () => {
  for (const host of [`127.0.0.1:${PORT}`, 'localhost', 'localhost:5190', 'evil.test', `evil.test:${PORT}`]) for (const path of ['/edit/', '/edit/api/all', '/edit/app.js', '/edit/play']) expect((await ask('GET', path, { host })).status, `${host} ${path}`).toBe(403);
  for (const site of ['cross-site', 'same-site']) expect((await ask('GET', '/edit/api/all', { 'sec-fetch-site': site })).status).toBe(403);
  for (const site of ['same-origin', 'none']) expect((await ask('GET', '/edit/', { 'sec-fetch-site': site })).status).toBe(200);
});
test('写入只收从这一页发来的 JSON；读取不改任何东西', async () => {
  const cases: [Record<string, string>, number][] = [[{ 'content-type': 'application/json' }, 403], [{ ...JSON_, origin: 'null' }, 403], [{ ...JSON_, origin: 'http://localhost:5190' }, 403], [{ ...JSON_, origin: `https://${HERE}` }, 403], [{ ...JSON_, origin: 'http://evil.test' }, 403], [{ ...JSON_, 'content-type': 'text/plain' }, 415], [{ ...JSON_, 'content-type': 'application/x-www-form-urlencoded' }, 415]];
  for (const [h, status] of cases) expect((await ask('POST', '/edit/api/note', h, note)).status, JSON.stringify(h)).toBe(status);
  for (const m of ['GET', 'PUT', 'DELETE']) expect((await ask(m, '/edit/api/note?piece=me&text=x', JSON_)).status, m).toBe(405);
  expect(await notes()).toEqual({});
  expect((await ask('POST', '/edit/api/note', JSON_, note)).status).toBe(200); expect(await notes()).toEqual({ me: '好' });
  expect((await ask('POST', '/edit/api/note', JSON_, '{坏')).status).toBe(400); expect((await ask('POST', '/edit/api/nothing', JSON_, '{}')).status).toBe(404);
  const no = await ask('POST', '/edit/api/save', JSON_, JSON.stringify({ files: [], create: [{ file: '../x.yaml', value: 1 }] })); expect(no.status).toBe(400); expect(no.text).toMatch(/不能写/);
});
test('页面和脚本都不连开发服务的自动刷新', async () => {
  const page = await ask('GET', '/edit/'), app = await ask('GET', '/edit/app.js'), css = await ask('GET', '/edit/style.css');
  expect(page.type).toMatch(/text\/html/); expect(app.type).toMatch(/javascript/); expect(css.type).toMatch(/text\/css/);
  for (const o of [page, app, css]) { expect(o.status).toBe(200); expect(o.text).not.toMatch(/@vite\/client|import\.meta\.hot|localhost:/); }
  expect(app.text.length).toBeGreaterThan(5000); expect(app.text).not.toMatch(/^\s*import\s/m);
  expect((await ask('GET', '/edit')).status).toBe(302); expect((await ask('GET', '/edit/nothing')).status).toBe(404);
}, 30_000);
test('存一处', async () => {
  const all = JSON.parse((await ask('GET', '/edit/api/all')).text) as { files: Record<string, { print: string }> }, f = 'talks/bookshop.yaml';
  const r = await ask('POST', '/edit/api/save', JSON_, JSON.stringify({ files: [{ file: f, print: all.files[f]!.print, ops: [{ set: '/keeper/start/lines/0/zh', to: '门开着。' }] }], create: [] }));
  expect(r.status).toBe(200); expect(JSON.parse(r.text)).toMatchObject({ ok: true }); expect(readFileSync(join(root, 'content', f), 'utf8')).toContain('zh: 门开着。\n');
});
test('只在开发时有，构建时没有', async () => {
  const has = async (command: 'build' | 'serve') => (await resolveConfig({ logLevel: 'error' }, command)).plugins.some((p) => p.name === 'offshore-edit');
  expect(await has('serve')).toBe(true); expect(await has('build')).toBe(false);
});
test('从别的网站点链接过来，页面打得开；别的都不行', async () => {
  const link = { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'navigate' };
  expect((await ask('GET', '/edit/', link)).status).toBe(200); for (const path of ['/edit/api/all', '/edit/app.js', '/edit/play']) expect((await ask('GET', path, link)).status, path).toBe(403);
  expect((await ask('GET', '/edit/', { 'sec-fetch-site': 'cross-site', 'sec-fetch-mode': 'no-cors' })).status).toBe(403);
});
test('没放上去的稿子和留言，开发服务也不往外给', async () => {
  const own = mkdtempSync(join(tmpdir(), 'offshore-deny-')); mkdirSync(join(own, '.edits/new'), { recursive: true }); for (const f of ['.edits/notes.json', '.edits/new/a.json', 'ok.json']) writeFileSync(join(own, f), '{"secret":1}');
  const s = await createServer({ root: own, configFile: false, logLevel: 'silent', cacheDir: join(own, '.vite'), server: { port: 5198, strictPort: true, watch: null }, optimizeDeps: { noDiscovery: true }, plugins: [editPlugin({ root: own, host: 'localhost:5198' })] }); await s.listen();
  try {
    const get = async (p: string) => (await fetch(`http://localhost:5198${p}`)).text();
    expect(await get('/ok.json')).toContain('secret'); for (const p of ['/.edits/notes.json', '/.edits/new/a.json', '/.edits/notes.json?raw', '/%2eedits/notes.json', '/.EDITS/notes.json', '/.edits/notes.json?import']) expect(await get(p), p).not.toContain('secret');
  } finally { await s.close(); rmSync(own, { recursive: true, force: true }); }
}, 30_000);
