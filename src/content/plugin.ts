import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import { inspect, untranslated } from './check.ts';
import type { Content, Item, Site, SiteItem, SiteWork, Work } from './types.ts';

const ID = 'virtual:content', SITE = 'virtual:site', IDS = [ID, SITE];

/** A post begins with a few lines of YAML between two `---`; other texts are nothing but text. */
function prose(name: string, text: string): unknown {
  if (!name.startsWith('posts/')) return text;
  const m = /^\s*---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n([\s\S]*))?$/.exec(text);
  return m ? { meta: parse(m[1]!), body: m[2] ?? '' } : { body: text };
}

/** The note on how to write one, and what an operating system leaves lying about. */
const NOT_POSTS = /^(README\.txt|\..*|Thumbs\.db|desktop\.ini)$/i;

/** The content files as they are, by their name under content/. A file that doesn’t belong stops it, unless `stray` is there to take its name. */
export function readTexts(dir: string, stray?: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = join(e.parentPath, e.name), name = relative(dir, full).split(sep).join('/');
    if (!/\.(ya?ml|md)$/.test(e.name)) {
      if (name.startsWith('posts/') && !NOT_POSTS.test(e.name)) if (stray) stray.push(name); else throw new Error(`${name}: 这里只放文章，文件名要以小写的 .md 结尾（<编号>.zh.md 或 <编号>.en.md）；图片放进 public/posts/`);
      continue;
    }
    out[name] = readFileSync(full, 'utf8');
  }
  return out;
}

export function parseTexts(texts: Record<string, string>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [name, raw] of Object.entries(texts)) {
    const text = raw.replace(/^\uFEFF/, '');
    try { out[name] = name.endsWith('.md') ? prose(name, text.replace(/\r\n/g, '\n')) : parse(text); } catch (cause) { throw new Error(`${name} 写错了格式：${(cause as Error).message}`, { cause }); }
  }
  return out;
}
export const readContentDir = (dir: string): Record<string, unknown> => parseTexts(readTexts(dir));

/** Leaves out what only the pages under ashore/ use. For works and items the types see to it that nothing is forgotten. */
function forGame({ copy, posts, about, now, works, items, ...rest }: Site): Content {
  const work = ({ added, plain, about, facts, mine, how, state, ...w }: SiteWork): Work & { [K in Exclude<keyof SiteWork, keyof Work>]?: never } => w;
  const item = ({ plain, ...o }: SiteItem): Item & { plain?: never } => o;
  return { ...rest, works: works.map(work), items: items.map(item) };
}

/** Validates content/ at build time and serves it: `virtual:content` is what the game needs, `virtual:site` is all of it. `quiet` keeps the warnings to itself. */
export function contentPlugin(root = process.cwd(), quiet = false): Plugin {
  const dir = resolve(root, 'content'), pictures = (kind: string) => resolve(root, 'public', kind);
  const watched = [dir, ...['covers', 'shelves', 'bottles', 'songs', 'posts'].map(pictures)];
  let building = false;
  return {
    name: 'offshore-content',
    configResolved: (c) => { building = c.command === 'build'; },
    resolveId: (id) => (IDS.includes(id) ? `\0${id}` : undefined),
    load(id) {
      if (!IDS.some((o) => id === `\0${o}`)) return undefined;
      const files = readContentDir(dir), left = building ? untranslated(files) : [];
      if (left.length) this.error(`还有 ${left.length} 处没翻译：\n${left.join('\n')}`);
      const { content, errors, warnings } = inspect(files, (kind, name) => existsSync(join(pictures(kind), name)));
      if (!content) this.error(`内容有 ${errors.length} 处错误：\n${errors.join('\n')}`);
      if (!quiet) warnings.forEach((w) => this.warn(w));
      return `export default ${JSON.stringify(id === `\0${SITE}` ? content : forGame(content))}`;
    },
    configureServer(server) {
      server.watcher.add(watched);
      server.watcher.on('all', (_, file) => {
        if (!watched.some((d) => file.startsWith(d))) return;
        for (const o of IDS) { const m = server.moduleGraph.getModuleById(`\0${o}`); if (m) server.moduleGraph.invalidateModule(m); }
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
