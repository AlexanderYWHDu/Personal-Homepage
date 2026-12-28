import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import { validate } from './validate.ts';

const ID = 'virtual:content';

export function readContentDir(dir: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile() || !/\.ya?ml$/.test(e.name)) continue;
    const full = join(e.parentPath, e.name);
    out[relative(dir, full).split(sep).join('/')] = parse(readFileSync(full, 'utf8'));
  }
  return out;
}

/** Validates content/ at build time and serves it as `virtual:content`. */
export function contentPlugin(root = process.cwd()): Plugin {
  const dir = resolve(root, 'content'), covers = resolve(root, 'public/covers');
  return {
    name: 'offshore-content',
    resolveId: (id) => (id === ID ? `\0${ID}` : undefined),
    load(id) {
      if (id !== `\0${ID}`) return undefined;
      const { content, errors, warnings } = validate(readContentDir(dir));
      if (!content) this.error(`内容有 ${errors.length} 处错误：\n${errors.join('\n')}`);
      for (const w of content.works) {
        if (w.image && !existsSync(join(covers, w.image))) { warnings.push(`works/${w.id}: 找不到封面 ${w.image}，显示占位图`); delete w.image; }
      }
      warnings.forEach((w) => this.warn(w));
      return `export default ${JSON.stringify(content)}`;
    },
    configureServer(server) {
      server.watcher.add([dir, covers]);
      server.watcher.on('all', (_, file) => {
        if (!file.startsWith(dir) && !file.startsWith(covers)) return;
        const m = server.moduleGraph.getModuleById(`\0${ID}`);
        if (m) server.moduleGraph.invalidateModule(m);
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
