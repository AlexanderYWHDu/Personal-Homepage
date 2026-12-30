import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import type { Plugin } from 'vite';
import { parse } from 'yaml';
import { pictures as shown } from '../ashore/markdown.ts';
import type { Content, Item, Site, SiteItem, SiteWork, Work } from './types.ts';
import { validate } from './validate.ts';

const ID = 'virtual:content', SITE = 'virtual:site', IDS = [ID, SITE];

/** A post begins with a few lines of YAML between two `---`; other texts are nothing but text. */
function prose(name: string, text: string): unknown {
  if (!name.startsWith('posts/')) return text;
  const m = /^\s*---[ \t]*\n([\s\S]*?)\n---[ \t]*(?:\n([\s\S]*))?$/.exec(text);
  return m ? { meta: parse(m[1]!), body: m[2] ?? '' } : { body: text };
}

/** The note on how to write one, and what an operating system leaves lying about. */
const NOT_POSTS = /^(README\.txt|\..*|Thumbs\.db|desktop\.ini)$/i;

export function readContentDir(dir: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const e of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!e.isFile()) continue;
    const full = join(e.parentPath, e.name), name = relative(dir, full).split(sep).join('/');
    if (!/\.(ya?ml|md)$/.test(e.name)) {
      if (name.startsWith('posts/') && !NOT_POSTS.test(e.name)) throw new Error(`${name}: 这里只放文章，文件名要以小写的 .md 结尾（<编号>.zh.md 或 <编号>.en.md）；图片放进 public/posts/`);
      continue;
    }
    const text = readFileSync(full, 'utf8').replace(/^\uFEFF/, '');
    try { out[name] = e.name.endsWith('.md') ? prose(name, text.replace(/\r\n/g, '\n')) : parse(text); } catch (cause) { throw new Error(`${name} 写错了格式：${(cause as Error).message}`, { cause }); }
  }
  return out;
}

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
  return {
    name: 'offshore-content',
    resolveId: (id) => (IDS.includes(id) ? `\0${id}` : undefined),
    load(id) {
      if (!IDS.some((o) => id === `\0${o}`)) return undefined;
      const { content, errors, warnings } = validate(readContentDir(dir));
      if (!content) this.error(`内容有 ${errors.length} 处错误：\n${errors.join('\n')}`);
      const check = (o: { image?: string }, kind: string, where: string) => {
        if (o.image && !existsSync(join(pictures(kind), o.image))) { warnings.push(`${where}: public/${kind}/ 里找不到 ${o.image}，先不显示`); delete o.image; }
      };
      for (const w of content.works) check(w, 'covers', `works/${w.id}`);
      for (const b of content.bottles) check(b, 'bottles', `bottles/${b.id}`);
      for (const b of content.thoughts) check(b, 'bottles', `thoughts/${b.id}`);
      for (const [name, list] of Object.entries(content.shelves)) for (const o of list) check(o, 'shelves', `shelves/${name} ${o.name.zh}`);
      const gone = content.posts.flatMap((p) => Object.entries(p.body).flatMap(([lang, text]) => [p.image, ...shown(text)].filter((f): f is string => !!f && !existsSync(join(pictures('posts'), f))).map((f) => `posts/${p.id}.${lang}.md: public/posts/ 里找不到 ${f}`)));
      if (gone.length) this.error(gone.join('\n'));
      content.tracks = content.tracks.filter((o) => {
        const there = existsSync(join(pictures('songs'), o.file));
        if (!there) warnings.push(`tracks.yaml: public/songs/ 里找不到 ${o.file}，先不列出`);
        return there;
      });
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
