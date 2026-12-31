import { readdirSync, readFileSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join, resolve } from 'node:path';
import { build, type Plugin, type Rolldown } from 'vite';
import { createStore, type Pictures, type Save, type Store } from './store.ts';
import type { Stale } from './words.ts';

const HERE = 'tools/edit', LIMIT = 40 * 1024 * 1024;
const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };
const PLAY = '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>看效果</title></head><body><div id="app"></div><script type="module" src="/tools/edit/play.tsx"></script></body></html>';

class Refusal extends Error { constructor(readonly status: number, message: string) { super(message); } }

/** Everything that changes something. The rest only looks. */
const WRITES: Record<string, (s: Store, o: any) => unknown> = {
  save: (s, o: Save) => s.save(o),
  note: (s, o: { piece: string; text: string }) => s.note(o.piece, o.text),
  translate: (s, o: { piece: string; on: boolean }) => s.translate(o.piece, o.on),
  stale: (s, o: { list: Stale[] }) => s.stale(o.list),
  draft: (s, o: { key: string; value: never }) => s.draft(o.key, o.value),
  picture: (s, o: { kind: Pictures; name: string; data: string }) => ({ name: s.picture(o.kind, o.name, Buffer.from(o.data, 'base64')) }),
};

function bodyOf(req: IncomingMessage): Promise<string> {
  return new Promise((done, fail) => {
    const parts: Buffer[] = []; let size = 0;
    req.on('data', (d: Buffer) => { size += d.length; if (size > LIMIT) { fail(new Refusal(413, '太大了')); req.destroy(); } else parts.push(d); });
    req.on('end', () => done(Buffer.concat(parts).toString('utf8'))); req.on('error', fail);
  });
}

/** The page the words are edited on, at /edit/ of the development server and nowhere else. `root` holds the content/ and public/ to work on. */
export function editPlugin({ root = process.cwd(), host = 'localhost:5190' }: { root?: string; host?: string } = {}): Plugin {
  let app: { at: number; code: string } | undefined;
  /** The page brings its own script, made here: anything Vite serves would tie it to the reload that every save sets off. */
  async function script(repo: string): Promise<string> {
    const newest = Math.max(...[HERE, 'src'].flatMap((d) => readdirSync(resolve(repo, d), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => statSync(join(e.parentPath, e.name)).mtimeMs)));
    if (app?.at === newest) return app.code;
    const out = await build({ configFile: false, root: repo, logLevel: 'error', publicDir: false, build: { write: false, minify: false, modulePreload: false, rolldownOptions: { input: resolve(repo, HERE, 'page/main.tsx') } } }) as Rolldown.RolldownOutput;
    app = { at: newest, code: out.output.filter((o) => o.type === 'chunk').map((o) => o.code).join('\n') };
    return app.code;
  }
  return {
    name: 'offshore-edit',
    apply: 'serve',
    // What Vite keeps to itself anyway, and what hasn’t been put on the site yet
    config: () => ({ server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem,key,p12,pfx,cer,der}', '.npmrc', '.yarnrc.yml', '**/.git/**', '**/.edits/**'] } } }),
    configureServer(server) {
      const store = createStore(root), repo = server.config.root, own = (f: string) => readFileSync(resolve(repo, HERE, 'page', f), 'utf8');
      async function answer(req: IncomingMessage, res: ServerResponse, path: string): Promise<void> {
        const send = (type: string, body: string | Uint8Array) => { res.setHeader('content-type', type); res.end(body); }, json = (v: unknown) => send('application/json; charset=utf-8', JSON.stringify(v ?? { ok: true }));
        if (req.headers.host !== host) throw new Refusal(403, `请用 http://${host}/edit/ 打开`);
        const write = /^api\/([a-z]+)$/.exec(path)?.[1], looks = write === 'all' || write === 'head';
        if (write !== undefined && !looks) {
          if (!Object.hasOwn(WRITES, write)) throw new Refusal(404, '没有这个');
          if (req.method !== 'POST') throw new Refusal(405, '只收 POST');
          if (req.headers.origin !== `http://${host}`) throw new Refusal(403, '不是从编辑页来的');
          if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new Refusal(415, '只收 JSON');
          const text = await bodyOf(req); let o: unknown;
          try { o = JSON.parse(text); } catch { throw new Refusal(400, '读不出来'); }
          json(await WRITES[write]!(store, o)); return;
        }
        if (req.method !== 'GET') throw new Refusal(405, '只收 GET');
        const visit = path === '' && req.headers['sec-fetch-mode'] === 'navigate';                                       // a link from anywhere: there is nothing on the page itself, and no one can frame it
        if (!visit && !['same-origin', 'none', undefined].includes(req.headers['sec-fetch-site'] as string | undefined)) throw new Refusal(403, '不是从编辑页来的');
        const picture = /^picture\/(covers|posts)\/([a-z0-9.-]+)$/.exec(path);
        if (path === '') send('text/html; charset=utf-8', own('index.html'));
        else if (path === 'app.js') send('text/javascript; charset=utf-8', await script(repo));
        else if (path === 'style.css') send('text/css; charset=utf-8', own('style.css'));
        else if (path === 'play') send('text/html; charset=utf-8', await server.transformIndexHtml('/edit/play', PLAY));
        else if (path === 'api/all') json(store.load());
        else if (path === 'api/head') json({ files: store.head() ?? null });
        else if (picture) { const f = store.pictureFile(picture[1] as Pictures, picture[2]!); if (!f) throw new Refusal(404, '没有这张图'); send(TYPES[picture[2]!.split('.').at(-1)!] ?? 'application/octet-stream', f); }
        else throw new Refusal(404, '没有这个');
      }
      server.middlewares.use((req, res, next) => {
        const { pathname } = new URL(req.url ?? '/', 'http://x');
        if (pathname === '/edit') { res.writeHead(302, { location: '/edit/' }).end(); return; }
        if (!pathname.startsWith('/edit/')) { next(); return; }
        res.setHeader('cache-control', 'no-store'); res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('x-frame-options', 'DENY');
        answer(req, res, pathname.slice('/edit/'.length)).catch((e: Error) => { res.statusCode = e instanceof Refusal ? e.status : /^不能写/.test(e.message) ? 400 : 500; if (res.statusCode === 500) server.config.logger.error(`编辑页：${e.stack ?? e.message}`); res.setHeader('content-type', 'text/plain; charset=utf-8'); res.end(e.message); });
      });
    },
  };
}
