import { resolve } from 'node:path';
import { runnerImport, type Plugin, type Rolldown } from 'vite';
import { contentPlugin } from '../content/plugin.ts';
import type { Assets } from './Document.tsx';
import type { Page } from './pages.tsx';

const CLIENT = 'src/ashore/client.ts', ENTRY = '/src/ashore/entry.tsx';
type Entry = { build(address: string): Page[]; feeds(address: string): { path: string; text: string }[] };
type Built = Rolldown.OutputChunk & { viteMetadata?: { importedCss: Set<string> } };

/** The scripts and styles a page needs. What the game uses as well is split off, so its styles hang on the chunks that are imported. */
function assetsOf(bundle: Rolldown.OutputBundle): Assets {
  const chunks = Object.values(bundle).filter((o): o is Built => o.type === 'chunk');
  const entry = chunks.find((o) => o.isEntry && o.facadeModuleId?.replaceAll('\\', '/').endsWith(`/${CLIENT}`));
  if (!entry) throw new Error(`${CLIENT} 没有构建出来`);
  const css = new Set<string>(), seen = new Set<string>();
  const visit = (o: Built) => {
    if (seen.has(o.fileName)) return;
    seen.add(o.fileName);
    for (const f of o.imports) { const next = chunks.find((c) => c.fileName === f); if (next) visit(next); }
    for (const f of o.viteMetadata?.importedCss ?? []) css.add(f);
  };
  visit(entry); seen.delete(entry.fileName);
  return { css: [...css], js: entry.fileName, preload: [...seen] };
}

/** Writes the pages under `ashore/` next to the game when building, and draws them on request while developing. `contentRoot` holds the content/ to use. */
export function ashorePlugin(address: string, contentRoot = process.cwd()): Plugin {
  let root = process.cwd();
  return {
    name: 'offshore-ashore',
    config: (_, { command }) => (command === 'build' ? { build: { rolldownOptions: { input: { ashore: CLIENT } } } } : {}),
    configResolved: (c) => { root = resolve(c.root); },
    // After Vite's own, which drops the chunks that held nothing but styles
    generateBundle: { order: 'post', async handler(_, bundle) {
      const assets = assetsOf(bundle);
      const { module } = await runnerImport<Entry>(ENTRY, { root, configFile: false, logLevel: 'error', plugins: [contentPlugin(contentRoot, true)] });
      for (const p of module.build(address)) this.emitFile({ type: 'asset', fileName: `${p.path}index.html`, source: p.render(assets) });
      for (const o of module.feeds(address)) this.emitFile({ type: 'asset', fileName: o.path, source: o.text });
    } },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const { pathname, search } = new URL(req.url ?? '/', 'http://x'), path = decodeURI(pathname).slice(1);
        if (/^ashore\/(en\/)?feed\.xml$/.test(path)) {
          server.ssrLoadModule(ENTRY).then((m) => { res.setHeader('content-type', 'application/xml; charset=utf-8'); res.end((m as Entry).feeds(address).find((o) => o.path === path)!.text); }).catch(next);
          return;
        }
        if (!/^ashore(\/|$)/.test(path) || /\.\w+$/.test(path)) { next(); return; }
        if (!path.endsWith('/')) { res.writeHead(302, { location: `/${path}/${search}` }).end(); return; }
        (async () => {
          const page = ((await server.ssrLoadModule(ENTRY)) as Entry).build(address).find((o) => o.path === path);
          if (!page) { next(); return; }
          const html = await server.transformIndexHtml(pathname, page.render({ css: [], js: CLIENT, preload: [] }));
          res.setHeader('content-type', 'text/html; charset=utf-8'); res.end(html);
        })().catch(next);
      });
    },
  };
}
