import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import { validate } from './validate.ts';

const ID = 'virtual:content';

export function readContentDir(dir: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !/\.(ya?ml|md)$/.test(e.name)) continue;
    const full = join(e.parentPath, e.name), text = readFileSync(full, 'utf8');
    const name = relative(dir, full).split(sep).join('/');
    try { out[name] = e.name.endsWith('.md') ? text.replace(/\r\n/g, '\n') : parse(text); } catch (cause) { throw new Error(`${name} 写错了格式：${(cause as Error).message}`, { cause }); }
  }
  return out;
}

/** Validates content/ at build time and serves it as `virtual:content`. */
export function contentPlugin(root = process.cwd()): Plugin {
  const dir = resolve(root, 'content'), pictures = (kind: string) => resolve(root, 'public', kind);
  const watched = [dir, ...['covers', 'shelves', 'bottles', 'songs'].map(pictures)];
  return {
    name: 'offshore-content',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return undefined;
      const { content, errors, warnings } = validate(readContentDir(dir));
      if (!content) this.error(`内容有 ${errors.length} 处错误：\n${errors.join('\n')}`);
      const check = (o: { image?: string }, kind: string, where: string) => {
        if (o.image && !existsSync(join(pictures(kind), o.image))) { warnings.push(`${where}: public/${kind}/ 里找不到 ${o.image}，先不显示`); delete o.image; }
      };
      for (const w of content.works) check(w, 'covers', `works/${w.id}`);
      for (const b of content.bottles) check(b, 'bottles', `bottles/${b.id}`);
      for (const b of content.thoughts) check(b, 'bottles', `thoughts/${b.id}`);
      for (const [name, list] of Object.entries(content.shelves)) for (const o of list) check(o, 'shelves', `shelves/${name} ${o.name.zh}`);
      content.tracks = content.tracks.filter((o) => {
        const there = existsSync(join(pictures('songs'), o.file));
        if (!there) warnings.push(`tracks.yaml: public/songs/ 里找不到 ${o.file}，先不列出`);
        return there;
      });
      warnings.forEach((w) => this.warn(w));
      return `export default ${JSON.stringify(content)}`;
    },
    configureServer(server) {
      server.watcher.add(watched);
      server.watcher.on('all', (_, file) => {
        if (!watched.some((d) => file.startsWith(d))) return;
        const m = server.moduleGraph.getModuleById(`\0${ID}`);
        if (m) server.moduleGraph.invalidateModule(m);
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
